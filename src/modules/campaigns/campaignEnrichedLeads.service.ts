import { Repository } from "typeorm";
import { CampaignEmailLead } from "./entities/campaignEmailLead.entity";
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";

@Injectable()
export class CampaignEnrichedLeadsProvider {
    
    constructor(
        @InjectRepository(CampaignEmailLead)
        private readonly campaignEnrichedLeadsRepository: Repository<CampaignEmailLead>
    ){}

    async getOne(id: number): Promise<CampaignEmailLead> {
        return await this.campaignEnrichedLeadsRepository.findOne({
            where: {id}
        });
    }
}