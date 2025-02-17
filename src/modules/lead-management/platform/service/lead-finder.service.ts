import { Injectable, Logger } from "@nestjs/common";
import { LeadsService } from "../../lead-providers/service/leads.service";
import { PeopleFiltersDto } from "../../lead-providers/dto/ocean-search-params.dto";
import { OceanPeopleSearchRequestDto } from "../../lead-providers/dto/ocean-people-serch-request.dto";
import { CompaniesFiltersDto } from "../../lead-providers/dto/ocean-search-params.dto";
import { CampaignLeadGenerationDto } from "src/modules/content/dto/campaign-lead-generation.dto";
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { RedisService } from "../../../redis/service/redis.service";
import { LeadsStorageService } from "../../lead-datastore/services/leads-storage.service";
import { EnrichmentResponse } from "../dto/ocean-webhook-request.dto";
import { CampaignsV2Service } from "../../../campaign-v2/campaignsv2.service";
import { CustomData } from "../../contact-finders/dtos/find-email-input.dto";
import { LeadTransactionService } from "./lead-transaction.service";
import { CompanyStorageService } from "../../lead-datastore/services/company-storage.service";
import { LeadResponse } from "../../lead-providers/dto/leads-response.dto";
import { OrganizationLead } from "../entities/organizationLeads.entity";
import { Lead } from "../entities/leads.entity";
import { LocationResolverLLMService } from "src/modules/LLM/agents/location-resolver/location-resolver";

@Injectable()
export class LeadFinderService {
    private readonly logger = new Logger(LeadFinderService.name)

    constructor(
        private readonly leadsService:LeadsService,
        private readonly redis:RedisService,
        private readonly leadsStorage:LeadsStorageService,
        private readonly companyStorage:CompanyStorageService,
        private readonly leadTransactionService:LeadTransactionService,
        private readonly campaignsV2Service:CampaignsV2Service,
        private readonly locationResolverLLMService:LocationResolverLLMService
    ) {}

    async getSampleLeads(peopleFilters:PeopleFiltersDto,companiesFilters:CompaniesFiltersDto){
        const oceanParams:OceanPeopleSearchRequestDto = {
            peopleFilters,
            companiesFilters,
            onePersonPerDomain:true,
            size:5
        }

        const leadsResponse = await this.leadsService.findLeads(oceanParams)

        return {
            leads:leadsResponse.leads,
            total:leadsResponse.total
        }
    }


    private redisKey(enrichmentId:string){
        return `enrichment:${enrichmentId}:target`
    }

    @OnEvent(Events.CREATED_CAMPAIGN_V2)
    async findLeads(data:CampaignLeadGenerationDto){

        const recentLeads = await this.leadsStorage.getRecentLeadsByOrganizationId(data.organizationId)
    
        if ( recentLeads.length > 0){
            const recentLeadsReferenceIds = recentLeads.map( lead => lead.referenceId)
            data.campaign.personParams.excludeIds = recentLeadsReferenceIds
        }

        const oceanParams:OceanPeopleSearchRequestDto = {
            peopleFilters: data.campaign.personParams,
            companiesFilters:data.campaign.companyParams,
            size:data.campaign.leadsPerDay,
            onePersonPerDomain:false
        }
        
        const findPhone = data.campaign.isPhoneEnrichEnabled
        const findEmail = data.campaign.isEmailEnrichEnabled

        const customData:CustomData = {
            campaignId:data.campaign.id.toString(),
            organizationId:data.organizationId.toString(),
            referenceId:null
        }
        
        const response = await this.leadsService.findLeads(
            oceanParams,
            findEmail,
            findPhone,
            customData
        )

        for (const lead of response.leads){
            const location = await this.locationResolverLLMService.getCityAndCountry(lead.city,lead.country)
            lead.city = location.city
            lead.country = location.country
        }

        const createLeads = response.leads.map(lead => {
            return {
                ...lead,
                lastEnrichment: new Date(),
                lastEmailValidation: null,
                lastPhoneValidation: null,
                organizationId: data.organizationId
            }
        })

        await this.leadsStorage.createBulkLeads(createLeads)

        if (findEmail || findPhone){
            const enrichmentKey = this.redisKey(response.response.enrichment_id)
            await this.redis.set(enrichmentKey,data.campaign.leadsPerDay.toString(),1200)

            return
        } 

        await this.saveLeadsWithoutEnrichment(response.leads,customData)
    }

    async saveLeadsWithoutEnrichment(leads:LeadResponse[], customData:CustomData){

        for (const lead of leads){
            await this.findAndStoreCompanies({referenceId:lead.referenceId,domain:lead.domain})
        }

        await this.leadTransactionService.createUnenrichedLeads(leads,customData)
    }

    async ingestLeads(enrichmentResponse:EnrichmentResponse){
        let enriched = 0

        const { id, datas } = enrichmentResponse
        const key = this.redisKey(id)
        const target:number = parseInt(await this.redis.get(key))

        const findAndStoreCompaniesPromises : Promise<void>[] = []
        const processEnrichmentPromises : Promise<{
            lead: Lead;
            organizationLead: OrganizationLead
        }>[] = []
        

        for (const lead of datas){
            const statusOfMostProbableEmail = lead.contact.emails.find(email => email.email === lead.contact.most_probable_email)

            if (! statusOfMostProbableEmail){
                continue
            }
        
            const { status } = statusOfMostProbableEmail

            if( status === "INVALID" ){
                continue
            }
            
            else if (status === "CATCH_ALL"){
                const verifiedEmail = await this.verifyCatchAllEmail(lead.contact.most_probable_email);

                if (! verifiedEmail){
                    continue
                } 

                lead.contact.most_probable_email = verifiedEmail
            }
            console.log(
                lead.contact.most_probable_email,
                lead.contact.most_probable_email_status,
                lead.contact.domain
            )
            processEnrichmentPromises.push(this.leadTransactionService.processEnrichmentData(lead));
            findAndStoreCompaniesPromises.push(this.findAndStoreCompanies({referenceId:lead.custom.referenceId,domain:lead.contact.domain}))
            enriched++
        }

        await Promise.all(processEnrichmentPromises)
        await Promise.all(findAndStoreCompaniesPromises)

        this.logger.log(`found ${enriched} enriched leads`)

        if (target === enriched){
            await this.redis.delete(key);
        }
        
        if (target > enriched){
            const newTarget = target - enriched;
            const campaignId = parseInt(datas[0].custom.campaignId)
            await this.findCampaignLeads(campaignId,newTarget);
            await this.redis.set(key,newTarget.toString());
        }
        
        return id
    }

    async verifyCatchAllEmail(email:string){
        const verifiedEmail = await this.leadsService.verifyEmail(email);

        if (verifiedEmail.status === "VALID"){
            return verifiedEmail.email
        }
        return null
    }

    async findCampaignLeads(campaignId:number,target:number){
        const campaign = await this.campaignsV2Service.getCampaignWithDetails(campaignId);
        campaign.leadsPerDay = target

        const payloadForAi:CampaignLeadGenerationDto = {
            campaign: campaign,
            organizationId:campaign.baseColumn.userOrganization.organization.id,
            isNewCampaign: true
        }

        await this.findLeads(payloadForAi);
    }

    async findAndStoreCompanies(data:{ referenceId:string,domain:string }){
        const company = await this.companyStorage.getCompanyIfFoundInLastMonth(data.domain)
        if (company){
            await this.companyStorage.updateComapanyAssociatedLeads(company.domain,data.referenceId)
            return
        } 
        const companies = await this.leadsService.findCompanies(data)
        await this.companyStorage.storeCompany(companies.company,data.referenceId)
    }
    
}

