import { In, Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { Campaign } from "../entities/campaigns.entity";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";

export class CampaignRepository {
    constructor(
        @InjectRepository(Campaign)
        private readonly repository: Repository<Campaign>
    ){}

    private async incrementCounter(campaignId: number, field: keyof Pick<Campaign, 
        'totalGeneratedLeads' | 
        'totalEmailReply' | 
        'totalLinkedinReply' | 
        'totalConnectionAccepted'
    >) {
        const queryRunner = new CustomQueryRunner();
        try {
            await queryRunner.startTransaction();
            
            const campaign = await queryRunner.read<Campaign>(Campaign, {
                where: { id: campaignId },
                lock: { mode: "pessimistic_write" }
            });

            await queryRunner.update<Campaign>(
                Campaign,
                { id: campaignId },
                { [field]: campaign[field] + 1 }
            );
            
            await queryRunner.commitTransaction();
        } catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        } finally {
            await queryRunner.release();
        }
    }

    async updateLeadGenerationCount(campaignId: number) {
        return this.incrementCounter(campaignId, 'totalGeneratedLeads' as const);
    }

    async updateEmailReplyCount(campaignId: number) {
        return this.incrementCounter(campaignId, 'totalEmailReply' as const);
    }

    async updateLinkedinReplyCount(campaignId: number) {
        return this.incrementCounter(campaignId, 'totalLinkedinReply' as const);
    }

    async updateConnectionAcceptedCount(campaignId: number) {
        return this.incrementCounter(campaignId, 'totalConnectionAccepted' as const);
    }

    async getCampaignDetails( userOrganizationIds:number[], parentCampaignId?:number ){
        return this.repository.find({
            where: {
                baseColumn: {
                    userOrganizationId: In(userOrganizationIds)
                },
                ...(parentCampaignId && { parentId: parentCampaignId }),
                isCurrent: true,
                isDeleted: false
            },
            relations: {
                parent: {
                    children: {
                        organizationLeads:{
                            contents:{
                                scheduledMail:true,
                                linkedinAction:true
                            },
                            communications:true
                    }
                }
             },
            },
            select:{
                parent:{
                    id:true,
                    isActive:true,
                    isCurrent:true,
                    campaignPlatforms:true,
                    leadsPerDay:true,
                    totalEstimatedLeads:true,
                    totalGeneratedLeads:true,
                    totalConnectionAccepted:true,
                    totalEmailReply:true,
                    totalLinkedinReply:true,
                    children:{
                        id:true,
                        organizationLeads:{
                            id:true,
                            createdAt:true,
                            leadStatus:true,
                            contents:{
                                id:true,
                                status:true,
                                type:true,
                                scheduledMail:{
                                    id:true,
                                    status:true
                                },
                                linkedinAction:{
                                    id:true,
                                    actionStatus:true,
                                    actionType:true
                                }
                            }
                        }
                    }
                }
            },      
            order:{
                parent:{
                    children:{
                        organizationLeads:{
                            createdAt:"DESC",
                            contents:{
                                createdAt:"DESC"
                            }
                        }
                    }
                }
            }
        });
    }
}