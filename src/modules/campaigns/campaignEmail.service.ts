import { Repository } from "typeorm";
import { CampaignEmail } from "./entities/campaignEmail.entity";
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CreateCampaignEmailDto } from "./dto/createCampaignEmail.dto";

@Injectable()
export class CampaignEmailProvider {

    constructor(
        @InjectRepository(CampaignEmail)
        private readonly campaignEmailRepository: Repository<CampaignEmail>
    ){}

    async create(data: CreateCampaignEmailDto): Promise<CampaignEmail> {
        const campaignEmail = this.campaignEmailRepository.create(data);
        return await this.campaignEmailRepository.save(campaignEmail);
    }

    async getOne(id: number): Promise<CampaignEmail> {
        return await this.campaignEmailRepository.findOne({
            where: { id }
        });
    }
}
