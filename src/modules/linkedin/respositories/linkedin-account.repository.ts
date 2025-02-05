import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { LinkedinAccount } from "../entities/linkedin-account.entity";
import { CreateLinkedinAccountDto } from "../dto/create-linkedin-account.dto";
import { LinkedinActionType } from "../entities/linkedin-actions.entity";
import { LinkedinActionStatus } from "../entities/linkedin-actions.entity";
import { LinkedinAccountActivityDto } from "../dto/linkedin-account-activity.dto";

@Injectable()
export class LinkedinAccountRepository {
    constructor(
        @InjectRepository(LinkedinAccount)
        private readonly linkedinAccountRepository: Repository<LinkedinAccount>
    ) {}

    async createLinkedinAccount(linkedinAccount: CreateLinkedinAccountDto): Promise<LinkedinAccount> {
        const newLinkedinAccount = this.linkedinAccountRepository.create(linkedinAccount);
        return this.linkedinAccountRepository.save(newLinkedinAccount);
    }

    async getLinkedinAccountsActivity(): Promise<LinkedinAccountActivityDto[]>{
        const last24Activity = await this.linkedinAccountRepository
            .createQueryBuilder('linkedinAccount')
            .leftJoinAndSelect('linkedinAccount.linkedinActions', 'actions')
            .select('linkedinAccount.id', 'linkedinAccountId')

            .addSelect(this.getActionTypeCase(LinkedinActionType.CONNECT, LinkedinActionStatus.COMPLETED), "completedConnections")
            .addSelect(this.getActionTypeCase(LinkedinActionType.MESSAGE, LinkedinActionStatus.COMPLETED), "completedMessages")
            .addSelect(this.getActionTypeCase(LinkedinActionType.CONNECT, LinkedinActionStatus.PENDING), "pendingConnections")
            .addSelect(this.getActionTypeCase(LinkedinActionType.MESSAGE, LinkedinActionStatus.PENDING), "pendingMessages")
            
            .addSelect('max(linkedinAccount.dailyConnectionCapacity)', 'dailyConnectionCapacity')
            .addSelect('max(linkedinAccount.dailyMessageCapacity)', 'dailyMessageCapacity')

            .addSelect("linkedinAccount.userOrganizationId", "userOrganizationId")
            .addSelect("linkedinAccount.organizationId", "organizationId")
            .addSelect("linkedinAccount.uniqueId", "uniqueId")

            .where('actions.createdAt > :date', {
                date: new Date(Date.now() - 24 * 60 * 60 * 1000)
            })
            .andWhere('linkedinAccount.isDisconnected = false')
            .andWhere('linkedinAccount.isActive = true')
            .groupBy('linkedinAccount.id')
            .getRawMany();

        return last24Activity;
    }

    getActionTypeCase(actionType: LinkedinActionType, actionStatus: LinkedinActionStatus){
        return `SUM(CASE WHEN actions.actionType = '${actionType}' AND actions.actionStatus = '${actionStatus}' THEN 1 ELSE 0 END)`
    }

    async flagDisconnected(accountId: string){
        return this.linkedinAccountRepository.update(
        {
            uniqueId: accountId
        },
        {
            isDisconnected: true
        }
    );
    }

    async findByUserOrganizationIds(permittedUserOrganizationIds:number[],linkedinAccountIds:number[]){
        return this.linkedinAccountRepository.find({
            where:{
                id:In(linkedinAccountIds),
                userOrganizationId:In(permittedUserOrganizationIds)
            }
        })
    }

    async findLinkedinAccountsByUserOrganizationId(userOrganizationIds:number[],organizationId:number){
        return this.linkedinAccountRepository.find({
            where:{
                userOrganizationId:In(userOrganizationIds),
                organizationId:organizationId,
                isDeleted:false
            },
            select:{
                id:true,
                organizationId:true,
                userOrganizationId:true,
                isActive:true,
                dailyConnectionCapacity:true,
                dailyMessageCapacity:true,
                isDisconnected:true,
                imageUrl:true,
                name:true
            }
        })
    }

    async findAllAccounts(){
        return this.linkedinAccountRepository.find({
            where:{
                isDeleted: false
            }
        });
    }

    async deleteLinkedinAccount(accountId: number){
        return this.linkedinAccountRepository.update(
            {
                id: accountId
            },
            {
                isDeleted: true
            }
        );
    }

    async activateDeactivateLinkedinAccount(accountId: number){
        const account = await this.linkedinAccountRepository.findOne({where: {id: accountId}});
        const status = account.isActive ? false : true;
        return this.linkedinAccountRepository.update(accountId, {
            isActive: status
        });
    }

    async getLinkedinAccountByUserOrganizationId(userOrganizationIds:number[],campaignId?:number){
        return this.linkedinAccountRepository.find({
            where:{
                userOrganizationId:In(userOrganizationIds),
                isDeleted:false,
                isActive:true,
                ...(campaignId && {  campaigns : { campaignId } })
            }
        }).catch((error)=>{
            throw new BadRequestException(error);
        })
    }
}