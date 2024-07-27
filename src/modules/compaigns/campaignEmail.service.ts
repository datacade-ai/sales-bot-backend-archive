import { Repository } from "typeorm";
import { CamapaignEmails } from "./entities/campaignEmails.entity";
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CreateCampaignEmailDto } from "./dto/createCampaignEmail.dto";

@Injectable()
export class CampaignEmailProvider {

    constructor(
        @InjectRepository(CamapaignEmails)
        private readonly campaignEmailRepository: Repository<CamapaignEmails>
    ){}

    async create(data: CreateCampaignEmailDto): Promise<CamapaignEmails> {
        const campaignEmail = this.campaignEmailRepository.create(data);
        return await this.campaignEmailRepository.save(campaignEmail);
    }

    async getOne(id: number): Promise<CamapaignEmails> {
        return await this.campaignEmailRepository.findOne({
            where: { id }
        });
    }
}
