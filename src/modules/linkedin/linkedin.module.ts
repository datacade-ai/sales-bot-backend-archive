import { Module } from "@nestjs/common";
import { LinkedinController } from "./linkedin.controller";
import { LinkedinAccountService } from "./linkedin-account.service";
import { LinkedinAccountRepository } from "./respositories/linkedin-account.repository";
import { LinkedinAccount } from "./entities/linkedin-account.entity";
import { TypeOrmModule } from "@nestjs/typeorm";
import { LinkedinCommunicationService } from "./linkedin-communication.service";
import { LinkedinActionsService } from "./linkedin-actions.service";
import { LinkedinActionsRepository } from "./respositories/linkedin-actions.repository";
import { LinkedinActions } from "./entities/linkedin-actions.entity";

@Module({
    controllers:[LinkedinController],
    providers:[
        LinkedinAccountService, 
        LinkedinAccountRepository, 
        LinkedinCommunicationService, 
        LinkedinActionsService, 
        LinkedinActionsRepository
    ],
    imports:[TypeOrmModule.forFeature([LinkedinAccount, LinkedinActions])],
    exports:[]
})
export class LinkedinModule{}