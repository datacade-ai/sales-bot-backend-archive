import { Repository } from "typeorm";
import { CampaignEnrichedLeads } from "./entities/campaignEnrichedLeads.entity";
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CreateCampaignEnrichLeadsDto } from "./dto/createCampaignEnrichLeads.dto";

@Injectable()
export class CampaignEnrichedLeadsProvider {
    
    constructor(
        @InjectRepository(CampaignEnrichedLeads)
        private readonly campaignEnrichedLeadsRepository: Repository<CampaignEnrichedLeads>
    ){}

    async create(data: CreateCampaignEnrichLeadsDto): Promise<CampaignEnrichedLeads> {
        const campaignEmail = this.campaignEnrichedLeadsRepository.create(data);
        return await this.campaignEnrichedLeadsRepository.save(campaignEmail);
    }    

    async getOne(id: number): Promise<CampaignEnrichedLeads> {
        return await this.campaignEnrichedLeadsRepository.findOne({
            where: {id}
        });
    }
}