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
            await this.companyModel.updateOne(
                { domain: company.domain },
                {
                    $set: {
                        ...company,
                        lastEnrichment: new Date()
                    },
                    $addToSet: { 'associatedLeads': referenceId }
                }
            );
            return
        } 

        await this.companyModel.create({
            ...company,
                lastEnrichment: new Date(),
                associatedLeads: [referenceId]
        });
        
    }

    async updateComapanyAssociatedLeads(companyDomain: string, referenceId: string) {
        await this.companyModel.updateOne(
            { domain: companyDomain },
            { $addToSet: { associatedLeads: referenceId } }
        );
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

    async getCompanyByDomain(domain: string) {
        const company = await this.companyModel.findOne({ 
            domain: domain, 
        });

        return company;
    }

    async getCompaniesByDomain(domains: string[]) {
        const companies = await this.companyModel.find(
            { 
                domain: { $in: domains }
            },
            {
                name: 1,
                logo: 1,
                domain: 1
            }
        );

        return companies;
    }
}

