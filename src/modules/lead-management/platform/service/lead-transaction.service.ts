import { Inject, Injectable } from "@nestjs/common";
import { LeadRepository } from "../repository/lead.repository";
import { OrganizationLeadRepository } from "../repository/organization-lead.repository";
import { CampaignsV2Service } from "../../../campaign-v2/campaignsv2.service";
import { LeadsStorageService } from "../../lead-datastore/services/leads-storage.service";
import { LeadResponse } from "../../lead-providers/dto/leads-response.dto";
import { CustomData } from "../../contact-finders/dtos/find-email-input.dto";
import { EnrichmentData } from "../dto/ocean-webhook-request.dto";

@Injectable()
export class LeadTransactionService {
    constructor(
        @Inject(LeadRepository)
        private readonly leadRepository:LeadRepository,

        @Inject(OrganizationLeadRepository)
        private readonly organizationLeadRepository:OrganizationLeadRepository,

        @Inject(CampaignsV2Service)
        private readonly campaignsV2Service:CampaignsV2Service,

        @Inject(LeadsStorageService)
        private readonly leadsStorage:LeadsStorageService
    ) {}

    async processEnrichmentData(enrichmentData:EnrichmentData){
        const datastoreLead = await this.leadsStorage.getLead(enrichmentData.custom.referenceId)
        console.log("datastoreLead =>",datastoreLead)
        datastoreLead.email = enrichmentData.contact.most_probable_email
        datastoreLead.phoneNumber = enrichmentData.contact.most_probable_phone
        datastoreLead.firstName = enrichmentData.contact.firstname
        datastoreLead.lastName = enrichmentData.contact.lastname
        datastoreLead.domain = enrichmentData.contact.domain
        datastoreLead.linkedinUrl = enrichmentData.contact.social_medias.find(media => media.type === 'LINKEDIN')?.url  
        this.leadsStorage.updateLead(datastoreLead)   
        console.log("updated datastoreLead")
        let lead
        let campaign
        try {
            campaign = await this.campaignsV2Service.getCampaignById(+enrichmentData.custom.campaignId)
            lead = await this.leadRepository.create({
                firstName:enrichmentData.contact.firstname,
                lastName:enrichmentData.contact.lastname,
                email:datastoreLead.email,
                phoneNumbers:datastoreLead.phoneNumber,
                domain:datastoreLead.domain,
                referenceId:enrichmentData.custom.referenceId,
                baseColumn:{
                    userOrganizationId:campaign.baseColumn.userOrganizationId,
                }
            })
        } catch (error) {
            throw new Error(`Failed to create lead: ${error.message}`);
        }
        console.log("created lead")
        const organizationLead = await this.organizationLeadRepository.create({
            leadId:lead.id,
            organizationId:+enrichmentData.custom.organizationId,
            campaignId:campaign.id,
        })
        console.log("created lead and organization lead")
        return {
            lead,
            organizationLead
        }
    }

    async createUnenrichedLeads(leads:LeadResponse[],customData:CustomData){
        const campaign = await this.campaignsV2Service.getCampaignById(+customData.campaignId)
        for (const lead of leads){
            const newLead = await this.leadRepository.create({
                firstName:lead.firstName,
                lastName:lead.lastName,
                email:lead.email,
                domain:lead.domain,
                referenceId:lead.referenceId,
                baseColumn:{
                    userOrganizationId:campaign.baseColumn.userOrganizationId,
                }
            })

            await this.organizationLeadRepository.create({
                leadId:newLead.id,
                organizationId:+customData.organizationId,
                campaignId:campaign.id,
            })
        }
    }
}
