import { Injectable } from "@nestjs/common";
import { EnrichmentType, FindEmailInputDto } from "../../contact-finders/dtos/find-email-input.dto";
import { OceanPeopleSearchRequestDto } from "../dto/ocean-people-serch-request.dto";
import { LeadResponse } from "../dto/leads-response.dto";
import { CustomData } from "../../contact-finders/dtos/find-email-input.dto";
import { EmailFindersService } from "../../contact-finders/service/email-finders.service";
import { OceanService } from "./ocean.service";

@Injectable()
export class LeadsService {
    constructor(
        private readonly oceanService:OceanService,
        private readonly emailFindersService:EmailFindersService
    ){}

    async findLeads(
        oceanParams:OceanPeopleSearchRequestDto,
        withEmail:boolean = false,
        withPhone:boolean = false,
        context:CustomData = { campaignId:null,referenceId:null,organizationId:null }

    ):Promise<{leads:LeadResponse[],response:{enrichment_id:string},total:number}>{
        const leads = await this.oceanService.getLeads(oceanParams)

        const findEmail = withEmail ? EnrichmentType.EMAIL : null
        const findPhone = withPhone ? EnrichmentType.PHONE : null

        let response = { enrichment_id:null }

        if ( ! findEmail && ! findPhone ) return { leads:leads.leads, response, total:leads.total }
        
        const datas = leads.leads.map(lead => {
            const newContext = {
                campaignId:context.campaignId,
                referenceId:lead.referenceId,
                organizationId:context.organizationId
            }
            const data:FindEmailInputDto = {
                firstname:lead.firstName,
                lastname:lead.lastName,
                domain:lead.domain,
                linkedin_url:lead.linkedinUrl,
                enrich_fields:[
                    findEmail,
                    findPhone
                ].filter(field => field !== null),
                custom:newContext
            }
        
            return data
        });

        const name = `${context.campaignId} - ${context.organizationId} - ${new Date().toISOString()}`
        response = await this.emailFindersService.fullEnrichFinding(datas,name)
    
        return {
            leads:leads.leads,
            response,
            total:leads.total
        }
    }

    async findCompanies(data:{referenceId:string,domain:string}){
        const company = await this.oceanService.getCompanyByDomain(data.domain)
        return {
            company,
            referenceId:data.referenceId
        }
    }

    async verifyEmail(email:string){
        const response = await this.emailFindersService.bounceBanVerification(email)
        return response
    }
}
