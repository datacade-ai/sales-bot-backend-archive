import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios from "axios";
import { OceanPeopleSearchRequestDto } from "./dto/ocean-people-serch-request.dto";
import { LeadResponse } from './dto/leads-response.dto';
import { EmploymentInstance } from './dto/leads-response.dto';
import { CompanyResponse } from "./dto/company-response.dto";

@Injectable()
export class OceanService {
    private readonly key:string;
    
    constructor(
        private readonly configService:ConfigService
    ){
        this.key = this.configService.get('OCEANIO_API_KEY');
    }
    // const data = {"peopleFilters":{"seniorities":["VP","Head","Director"]},"companiesFilters":{"countries":["gb"]}};
    // 
    // await get(LeadFinderService).getSampleLeads(pp,cp)

    async getCount(request:OceanPeopleSearchRequestDto){
        const url = 'https://example.invalid'
        request.size = 1;
        const response = await this.post(url,request);
        return response.total;
    }

    async getRawLeads(request:OceanPeopleSearchRequestDto){
        const url = 'https://example.invalid'
        const response = await this.post(url,request);
        return response.people;
    }

    async getLeads(request: OceanPeopleSearchRequestDto): Promise<LeadResponse[]> {
        const rawLeads = await this.getRawLeads(request);

        return this.oceanResponseToLeads(rawLeads);
    }

    async getCompanyByDomain(domain:string):Promise<CompanyResponse>{
        const rawCompany = await this.getRawCompanyByDomain(domain);
        return this.oceanResponseToCompany(rawCompany);
    }

    async getRawCompanyByDomain(domain:string) {
        const url = `https://example.invalid`;
        const response = await this.post(url,{"company": {"domain": domain}});
        return response.data;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private oceanResponseToCompany(company: Record<string, any>): CompanyResponse {
        const companyResponse: CompanyResponse = {
            domain: company.domain,
            countries: company.countries,
            primaryCountry: company.primaryCountry,
            companySize: company.companySize,
            industryCategories: company.industryCategories,
            industries: company.industries,
            keywords: company.keywords,
            employeeCountOcean: company.employeeCountOcean,
            employeeCountLinkedin: company.employeeCountLinkedin,
            yearFounded: company.yearFounded,
            description: company.description,
            logo: company.logo,
            technologies: company.technologies,
            technologyCategories: company.technologyCategories,
            linkedinUrl: company.medias?.linkedin?.url,
            name: company.name,
            locations: company.locations,
            departmentSizes: company.departmentSizes,
            rootUrl: company.rootUrl
        };
        
        return companyResponse;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private oceanResponseToLeads(leads: Record<string, any>[]): LeadResponse[] {
        const result: LeadResponse[] = [];

        for (const lead of leads) {
            const currentEmployment:EmploymentInstance = {
                organizationName: lead.domain,
                jobTitle: lead.jobTitle
            };

            const leadObj:LeadResponse = {
                referenceId: lead.id,
                firstName: lead.firstName,
                lastName: lead.lastName,
                linkedinUrl: lead.linkedinUrl,
                domain: lead.domain,
                title: lead.jobTitle,
                photoUrl: lead.photo,
                country: lead.country,
                city: lead.location ? lead.location.split(',')[0].trim() : null,
                headline: lead.summary,
                leadEmploymentHistory: [currentEmployment],
                location: lead.location,
                titleEnglish: lead.jobTitleEnglish,
            }


            result.push(leadObj);
        }

        return result;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async post(url:string,data:Record<string,any>){
        const authUrl = `${url}?apiToken=${this.key}`;
        const response = await axios.post(authUrl,data,{
            validateStatus: () => true
        });
        if(response.status >= 200 && response.status < 300){
            return response.data;
        }
        console.error(JSON.stringify(response.data));
        throw new Error(response.data);
    }
}
