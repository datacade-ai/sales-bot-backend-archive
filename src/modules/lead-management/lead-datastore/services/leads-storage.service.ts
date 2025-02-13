import { Injectable } from "@nestjs/common";
import { LeadDocument } from "../schemas/leads.schema";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { LeadCreationDto } from "../dto/lead-creation.dto";

@Injectable()
export class LeadsStorageService {

    constructor(
        @InjectModel(LeadDocument.name)
        private readonly leadModel: Model<LeadDocument>
    ){}

    async createLead(lead: LeadCreationDto) {
        const existingLead = await this.leadModel.findOne({ referenceId: lead.referenceId });
        
        if (existingLead) {
            // If lead exists, update it while keeping the same referenceId
            return this.leadModel.findByIdAndUpdate(
                existingLead._id,
                lead,
                { new: true }
            );
        }

        // If lead doesn't exist, create new
        const leadDocument = new this.leadModel(lead);
        await leadDocument.save();
        return leadDocument;
    }

    async createBulkLeads(leads: LeadCreationDto[]) {
        const operations = await Promise.all(
            leads.map(async (lead) => {
                const existingLead = await this.leadModel.findOne({ referenceId: lead.referenceId });
                
                if (existingLead) {
                    // Update existing lead
                    return this.leadModel.findByIdAndUpdate(
                        existingLead._id,
                        lead,
                        { new: true }
                    );
                }
                
                // Create new lead
                return new this.leadModel(lead).save();
            })
        );

        return operations;
    }

    async updateLead(lead:LeadCreationDto){
        const leadDocument = await this.leadModel.findOneAndUpdate({referenceId:lead.referenceId}, lead, {new: true})
        return leadDocument
    }

    async getLead(referenceId:string){
        const leadDocument = await this.leadModel.findOne({referenceId})
        return leadDocument
    }

    async getRecentLeadsByOrganizationId(organizationId: number) {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        return this.leadModel.find({
            organizationId,
            createdAt: {
                $gte: thirtyDaysAgo,
                $lte: new Date()
            }
        }).exec();
    }
}