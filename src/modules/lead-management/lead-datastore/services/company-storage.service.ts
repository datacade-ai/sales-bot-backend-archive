import { Injectable } from "@nestjs/common";
import { CompanyDocument } from "../schemas/company.schema";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { CompanyResponse } from "../../lead-providers/dto/company-response.dto";

@Injectable()
export class CompanyStorageService {
    constructor(
        @InjectModel(CompanyDocument.name)
        private readonly companyModel: Model<CompanyDocument>
    ) {}

    async storeCompany(company: CompanyResponse, referenceId: string) {
        const existingCompany = await this.companyModel.findOne({ domain: company.domain });

        if (existingCompany) {
            // Update existing company and append referenceId if not already present
            await this.companyModel.updateOne(
                { domain: company.domain },
                {
                    $set: {
                        ...company,
                        lastEnrichment: new Date()
                    },
                    $addToSet: { associatedLeads: referenceId }
                }
            );
        } else {
            // Create new company
            await this.companyModel.create({
                ...company,
                lastEnrichment: new Date(),
                associatedLeads: [referenceId]
            });
        }
    }

    async getCompanyIfFoundInLastMonth(domain: string) {
        const company = await this.companyModel.findOne({ 
            domain: domain, 
            lastEnrichment: { 
                $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) 
            } 
        });
        return company;
    }
}

