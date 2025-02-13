import { Injectable } from "@nestjs/common";
import { LeadRepository } from "../repository/lead.repository";
import { OrganizationLeadRepository } from "../repository/organization-lead.repository";
import { CampaignsV2Service } from "../../../campaign-v2/campaignsv2.service";
import { LeadsStorageService } from "../../lead-datastore/services/leads-storage.service";
import { LeadResponse } from "../../lead-providers/dto/leads-response.dto";
import { CustomData } from "../../contact-finders/dtos/find-email-input.dto";
import { EnrichmentData } from "../dto/ocean-webhook-request.dto";
import { Lead } from "../entities/leads.entity";
import { Events } from "../../../../events/events.enum";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { CompanyStorageService } from "../../lead-datastore/services/company-storage.service";

@Injectable()
export class LeadTransactionService {
    constructor(
        private readonly leadRepository:LeadRepository,
        private readonly organizationLeadRepository:OrganizationLeadRepository,
        private readonly campaignsV2Service:CampaignsV2Service,
        private readonly leadsStorage:LeadsStorageService,
        private readonly eventEmitter:EventEmitter2,
        private readonly companyStorage:CompanyStorageService
    ) {}

    async processEnrichmentData(enrichmentData:EnrichmentData){
        let lead:Lead = null
        const referenceId = enrichmentData.custom.referenceId
        const datastoreLead = await this.leadsStorage.getLead(enrichmentData.custom.referenceId)
        console.log("datastoreLead =>",datastoreLead)
        datastoreLead.email = enrichmentData.contact.most_probable_email
        datastoreLead.phoneNumber = enrichmentData.contact.most_probable_phone
        datastoreLead.firstName = enrichmentData.contact.firstname
        datastoreLead.lastName = enrichmentData.contact.lastname
        datastoreLead.domain = enrichmentData.contact.domain
        datastoreLead.linkedinUrl = enrichmentData.contact.social_medias.find(media => media.type === 'LINKEDIN')?.url  
        this.leadsStorage.updateLead(datastoreLead)   
        const campaign = await this.campaignsV2Service.getCampaignById(+enrichmentData.custom.campaignId)

        const leadToSave = this.leadRepository.create({
            firstName:enrichmentData.contact.firstname,
            lastName:enrichmentData.contact.lastname,
            email:datastoreLead.email,
            phoneNumbers:datastoreLead.phoneNumber,
            domain:datastoreLead.domain,
            title:datastoreLead.title,
            referenceId:enrichmentData.custom.referenceId,
            baseColumn:{
                userOrganizationId:campaign.baseColumn.userOrganizationId,
            }
        })

        lead = await this.leadRepository.findOneByReferenceId(referenceId)

        if(lead){
            await this.leadRepository.updateById(lead.id, leadToSave)
        }else{
            lead = await this.leadRepository.saveLead(leadToSave)
        }

        const organizationLead = await this.organizationLeadRepository.create({
            leadId:lead.id,
            organizationId:+enrichmentData.custom.organizationId,
            campaignId:campaign.id,
        })

        await this.generateResearchData(organizationLead.id)

        return {
            lead,
            organizationLead
        }
    }

    async createUnenrichedLeads(leads:LeadResponse[],customData:CustomData){
        const campaign = await this.campaignsV2Service.getCampaignById(+customData.campaignId)
        for (const lead of leads){
            const newLead = this.leadRepository.create({
                firstName:lead.firstName,
                lastName:lead.lastName,
                email:lead.email,
                domain:lead.domain,
                referenceId:lead.referenceId,
                title:lead.title,
                baseColumn:{
                    userOrganizationId:campaign.baseColumn.userOrganizationId,
                }
            })

            await this.leadRepository.saveLead(newLead)

            await this.organizationLeadRepository.create({
                leadId:newLead.id,
                organizationId:+customData.organizationId,
                campaignId:campaign.id,
            })
        }
    }

    async generateResearchData(organizationLeadId:number){
        const organizationLeadWithRelations = await this.organizationLeadRepository.getOrganizationLeadDataForResearch(organizationLeadId)
        const company = await this.companyStorage.getCompanyByDomain(organizationLeadWithRelations.lead.domain)

        this.eventEmitter.emit(Events.CREATE_RESEARCH_DATA ,{
            context:{
                organizationLeadId: organizationLeadWithRelations.id,
                userOrganizationId: organizationLeadWithRelations.userOrganizationId
            },
            companyName: company.name,
            companyDescription: company.description,
            companyWebsite: company.rootUrl,
            companyDomain: company.domain,
            leadName: organizationLeadWithRelations.lead.firstName + " " + organizationLeadWithRelations.lead.lastName,
            leadTitle: organizationLeadWithRelations.lead.title,
            productName: organizationLeadWithRelations.campaign.productService,
            productDescription: organizationLeadWithRelations.campaign.productServiceDescription,
            productServiceName: organizationLeadWithRelations.campaign.productServiceName,
            keyFeatures: organizationLeadWithRelations.campaign.keyFeatures,
            painPoints: organizationLeadWithRelations.campaign.painPoints,
            proofPoints: organizationLeadWithRelations.campaign.proofPoints
        })    
    }
}