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
import { Cron, CronExpression } from "@nestjs/schedule";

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

    private async saveOrUpdateLead(leadToSave: Lead, referenceId: string): Promise<Lead> {
        const existingLead = await this.leadRepository.findOneByReferenceId(referenceId);
        
        if (existingLead) {
            await this.leadRepository.updateById(existingLead.id, leadToSave);
            return existingLead;
        }
        
        return this.leadRepository.saveLead(leadToSave);
    }

    private async createOrganizationLead(leadId: number, organizationId: string, campaignId: number, userOrganizationId: number) {
        return this.organizationLeadRepository.create({
            leadId,
            organizationId: parseInt(organizationId),
            campaignId,
            userOrganizationId
        });
    }

    async processEnrichmentData(enrichmentData:EnrichmentData){
        let lead:Lead = null
        const referenceId = enrichmentData.custom.referenceId
        const datastoreLead = await this.leadsStorage.getLead(enrichmentData.custom.referenceId)
        const linkedinUrl = enrichmentData.contact.social_medias.find(media => media.type === 'LINKEDIN')?.url
        datastoreLead.email = enrichmentData.contact.most_probable_email
        datastoreLead.phoneNumber = enrichmentData.contact.most_probable_phone
        datastoreLead.firstName = enrichmentData.contact.firstname
        datastoreLead.lastName = enrichmentData.contact.lastname
        datastoreLead.domain = enrichmentData.contact.domain
        datastoreLead.linkedinUrl = datastoreLead.linkedinUrl || linkedinUrl

        await this.leadsStorage.updateLead(datastoreLead)   
        const campaign = await this.campaignsV2Service.getCampaignById(+enrichmentData.custom.campaignId)

        const leadToSave = this.leadRepository.create({
            firstName:enrichmentData.contact.firstname,
            lastName:enrichmentData.contact.lastname,
            email:datastoreLead.email,
            phoneNumbers:datastoreLead.phoneNumber,
            domain:datastoreLead.domain,
            title:datastoreLead.title,
            referenceId:enrichmentData.custom.referenceId,
            linkedinURL:datastoreLead.linkedinUrl,
            photoURL:datastoreLead.photoUrl,
            city:datastoreLead.city,
            country:datastoreLead.country,
            baseColumn:{
                userOrganizationId:campaign.baseColumn.userOrganizationId,
            }
        })

        lead = await this.saveOrUpdateLead(leadToSave, referenceId)

        const organizationLead = await this.createOrganizationLead(
            lead.id,
            enrichmentData.custom.organizationId,
            campaign.id,
            campaign.baseColumn.userOrganizationId
        )

        await this.generateResearchData(organizationLead.id)
        return {
            lead,
            organizationLead
        }
    }

    async createUnenrichedLeads(leads:LeadResponse[],customData:CustomData){
        const campaign = await this.campaignsV2Service.getCampaignById(+customData.campaignId)
        const leadsToSave:Lead[] = []
        
        for (const lead of leads){

            const newLead = this.leadRepository.create({
                firstName:lead.firstName,
                lastName:lead.lastName,
                email:lead.email,
                domain:lead.domain,
                referenceId:lead.referenceId,
                title:lead.title,
                linkedinURL:lead.linkedinUrl,
                photoURL:lead.photoUrl,
                city:lead.city,
                country:lead.country,
                baseColumn:{
                    userOrganizationId:campaign.baseColumn.userOrganizationId,
                }
            })

            leadsToSave.push(newLead)
        }

        const leadsSaved = await this.leadRepository.saveMany(leadsToSave)
        const organizationLeadsToSave = leadsSaved.map(lead => ({
            leadId:lead.id,
            organizationId: parseInt(customData.organizationId),
            campaignId:campaign.id,
            userOrganizationId: campaign.baseColumn.userOrganizationId
        }))

        await this.organizationLeadRepository.createMany(organizationLeadsToSave)
    }


    async runFlowFromResearchForErroredLeads(campaignId:number){
        const erroredLeads = await this.organizationLeadRepository.getErroredLeadsByCampaignId(campaignId)
        for (const lead of erroredLeads){
            await this.generateResearchData(lead.id)
        }
    }

    @Cron(CronExpression.EVERY_30_MINUTES)
    async runFlowFromResearchForAllErroredLeads(){
        const erroredLeads = await this.organizationLeadRepository.getAllErroredLeads();
        await Promise.all(erroredLeads.map(lead => this.generateResearchData(lead.id)));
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