import { Repository } from "typeorm";
import { CampaignEmails } from "./entities/campaignEmails.entity";
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CreateCampaignEmailDto } from "./dto/createCampaignEmail.dto";

@Injectable()
export class CampaignEmailProvider {

    constructor(
        @InjectRepository(CampaignEmails)
        private readonly campaignEmailRepository: Repository<CampaignEmails>
    ){}

    async create(data: CreateCampaignEmailDto): Promise<CampaignEmails> {
        const campaignEmail = this.campaignEmailRepository.create(data);
        return await this.campaignEmailRepository.save(campaignEmail);
    }

    async getOne(id: number): Promise<CampaignEmails> {
        return await this.campaignEmailRepository.findOne({
            where: { id }
        });
    }
}
