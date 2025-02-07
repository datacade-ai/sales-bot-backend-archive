import { forwardRef, Module } from "@nestjs/common";
import { LinkedinController } from "./linkedin.controller";
import { LinkedinAccountService } from "./linkedin-account.service";
import { LinkedinAccountRepository } from "./respositories/linkedin-account.repository";
import { LinkedinAccount } from "./entities/linkedin-account.entity";
import { TypeOrmModule } from "@nestjs/typeorm";
import { LinkedinCommunicationService } from "./linkedin-communication.service";
import { LinkedinActionsService } from "./linkedin-actions.service";
import { LinkedinActionsRepository } from "./respositories/linkedin-actions.repository";
import { LinkedinActions } from "./entities/linkedin-actions.entity";
import { LinkedinCampaignService } from "./linkedin-campaign.service";
import { LinkedinCampaignRepository } from "./respositories/linkedin-campaign.repository";
import { LinkedinCampaign } from "./entities/linkedin-campaign.entity";
import { ContentModule } from "../content/content.module";
import { CommunicationModule } from "../communication/communication.module";
@Module({
    controllers:[LinkedinController],
    providers:[
        LinkedinAccountService, 
        LinkedinAccountRepository, 
        LinkedinCommunicationService, 
        LinkedinActionsService, 
        LinkedinActionsRepository,
        LinkedinCampaignService,
        LinkedinCampaignRepository
    ],
    imports:[
        TypeOrmModule.forFeature([LinkedinAccount, LinkedinActions, LinkedinCampaign]),
        forwardRef(()=>ContentModule),
        CommunicationModule
    ],
    exports:[LinkedinAccountService,LinkedinCampaignService,LinkedinActionsService]
})
export class LinkedinModule{}