import { Inject, Injectable, Logger } from "@nestjs/common";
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

@Injectable()
export class LeadFinderService {
    private readonly logger = new Logger(LeadFinderService.name)

    constructor(
        @Inject(LeadsService)
        private readonly leadsService:LeadsService,

        @Inject(RedisService)
        private readonly redis:RedisService,

        @Inject(LeadsStorageService)
        private readonly leadsStorage:LeadsStorageService,

        @Inject(CompanyStorageService)
        private readonly companyStorage:CompanyStorageService,

        @Inject(LeadTransactionService)
        private readonly leadTransactionService:LeadTransactionService,

        @Inject(CampaignsV2Service)
        private readonly campaignsV2Service:CampaignsV2Service
    ) {}

    async getSampleLeads(peopleFilters:PeopleFiltersDto,companiesFilters:CompaniesFiltersDto){
        const oceanParams:OceanPeopleSearchRequestDto = {
            peopleFilters,
            companiesFilters,
            onePersonPerDomain:true,
            size:5
        }

        const leadsResponse = await this.leadsService.findLeads(oceanParams)

        return leadsResponse.leads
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

        // send leads to the frontend temporarily and find their emails and 
        // phones while we wait for the webhook to be hit

        if (findEmail || findPhone){
            const enrichmentKey = this.redisKey(response.response.enrichment_id)
            console.log(enrichmentKey)
            await this.redis.set(enrichmentKey,data.campaign.leadsPerDay.toString())
        } else {
            // considering that no phone number or email had to be found. 
            // it is inferred that the campaign was only lead generation for linkedin
            for (const lead of response.leads){
                await this.findAndStoreCompanies({referenceId:lead.referenceId,domain:lead.domain})
            }
            await this.leadTransactionService.createUnenrichedLeads(response.leads,customData)
        }
    }

    async ingestLeads(enrichmentResponse:EnrichmentResponse){
        console.log("==================================")
        console.log(enrichmentResponse)
        console.log("==================================")
        const key = this.redisKey(enrichmentResponse.id)
        const target:number = +await this.redis.get(key)
        let enriched = 0
        console.log(key,target)
        for (const lead of enrichmentResponse.datas){
            const statusOfMostProbableEmail = lead.contact.emails.find(email => email.email === lead.contact.most_probable_email)
            
            if (statusOfMostProbableEmail.status === "CATCH_ALL"){
                
                const verifiedEmail = await this.leadsService.verifyEmail(lead.contact.most_probable_email);
                
                if (verifiedEmail.status === "VALID"){
                    lead.contact.most_probable_email = verifiedEmail.email
                } else {
                    continue;
                }
            
            } else if (statusOfMostProbableEmail.status === "INVALID"){
            
                continue;
            
            }

            enriched++
            console.log(lead.contact.emails)
            await this.leadTransactionService.processEnrichmentData(lead);
            console.log("processes enrichment data")
            await this.findAndStoreCompanies({referenceId:lead.custom.referenceId,domain:lead.contact.domain})
            console.log("stores company")
        }
        console.log(`found ${enriched} enriched leads`)
        
        if (target < enriched){
            // since target is less than enriched, we need more leads to meet the target
            const newTarget = target - enriched;
            await this.findCampaignLeads(+enrichmentResponse.datas[0].custom.campaignId,newTarget);
            
            await this.redis.delete(key);
            await this.redis.set(key,newTarget.toString());
        }
        
        return enrichmentResponse.id
    }

    async findCampaignLeads(campaignId:number,target:number){
        const campaign = await this.campaignsV2Service.getCampaignWithDetails(campaignId);
        campaign.leadsPerDay = target
        const payloadForAi:CampaignLeadGenerationDto = {
            campaign: campaign,
            organizationId:campaign.baseColumn.userOrganization.organization.id,
            isNewCampaign: true
        }

        this.findLeads(payloadForAi);
    }

    redisKey(enrichmentId:string){
        return `enrichment:${enrichmentId}:target`
    }

    async findAndStoreCompanies(data:{referenceId:string,domain:string}){
        const company = await this.companyStorage.getCompanyIfFoundInLastMonth(data.domain)
        if (company){
            await this.companyStorage.updateComapanyAssociatedLeads(company.domain,data.referenceId)
        } else {
            const companies = await this.leadsService.findCompanies(data)
            await this.companyStorage.storeCompany(companies.company,data.referenceId)
        }
    }
}

