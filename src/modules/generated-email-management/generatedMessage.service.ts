import { Injectable,Inject, forwardRef, NotFoundException, Logger, BadRequestException } from "@nestjs/common";
import { GenerateMessage } from "./entities/generateMessage.entity";
import { Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { LeadManagementService } from "../lead-management/leadManagement.service";
import { EmailStatus } from "./dto/statuses.enum";
import { RequestUpdateMessageDto } from "./dto/request-update-message.dto";
import { Followups } from "./entities/followup.entity";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { FollowupStatus } from "./dto/followup-status .enum";
import { GenerateMessageDto } from "./dto/create-generated-message.dto";
import { CommonUtils } from "src/utils/common-utils";
import { LinkedinContentService } from "../linkedin-messages/linkedin-content.service";
// import { SchedulingService } from "./scheduling.service";
import { FollowupService } from "./followup.service";
import { ScheduleFollowUpDto } from "./dto/schedule-follow-up.dto";
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";

@Injectable()
export class GeneratedMessageService {
    
    logger = new Logger(GeneratedMessageService.name)
    
    constructor(
        @InjectRepository(GenerateMessage)
        private readonly generatedMessageRepository: Repository<GenerateMessage>,

        @Inject(forwardRef(()=>LeadManagementService))
        private readonly leadManagementService: LeadManagementService,

        @InjectRepository(Followups)
        private readonly followupRepository: Repository<Followups>,
        
        private readonly linkedinContentService: LinkedinContentService,

        // @Inject(forwardRef(()=>SchedulingService))
        // private readonly schedulingService: SchedulingService,

        private readonly followupService: FollowupService
    ) {}

    private async findMessagesByLeadIdAndCampaignId(leadId:number,campaignId:number){
        return this.generatedMessageRepository.findOne({
            where:{
                leadId,
                campaignId
            },
            relations:{
                followups:true
            }
        })
    }

    async findWorkflowMessagesByLeadIdAndCampaignId(leadId:number,campaignId:number){
        return this.generatedMessageRepository.findOne({
            where:{
                leadId,
                campaignId,
                status: EmailStatus.IN_WORKFLOW
            },
            relations:{
                followups:true
            }
        })
    }
    
    async getPendingGeneratedMessages(userOrganizationIds:number[],organizationId:number,page:number,recordsOnPage:number , parentCampaignId:number){
        
        recordsOnPage = recordsOnPage || 10;
        page = page || 1;

        const query = this.generatedMessageRepository
            .createQueryBuilder("generateMessage")
            .leftJoin("generateMessage.lead","lead")
            .leftJoin("lead.recipientCompany","recipientCompany")
            .innerJoin("generateMessage.campaign","campaign")
            .where("generateMessage.baseColumn.userOrganizationId IN (:...userOrganizationIds)",{ userOrganizationIds })
            .andWhere("generateMessage.status = :status",{status:EmailStatus.PENDING})
            .andWhere("generateMessage.isCurrent = :current",{current:true})
            .andWhere("generateMessage.isDeleted = :deleted",{deleted:false})
            .andWhere("lead.isDeleted = :deleted",{deleted:false})
            .andWhere("generateMessage.isDiscarded = :discarded",{discarded:false})
            .select([
                "generateMessage.subject",
                "generateMessage.body",
                "generateMessage.parentMessageId",
                "generateMessage.campaignId",
                "generateMessage.createdAt",
                "lead.firstName",
                "lead.lastName",
                "lead.email",
                "lead.title",
                "lead.photoURL",
                "lead.headline",
                "lead.state",
                "lead.city",
                "lead.country",
                "lead.id",
                "recipientCompany.companyName",
                "recipientCompany.logoURL",
                "campaign.name"
            ])
            .addSelect("generateMessage.id","generatedMessageId")
            .addSelect("lead.id","leadId")
            .orderBy("generateMessage.createdAt","DESC")
        
        if(parentCampaignId){
            query.andWhere("campaign.parentId = :parentCampaignId",{ parentCampaignId })
        }

        const pending = await query
            .limit(recordsOnPage)
            .offset((page - 1) * recordsOnPage)
            .getRawMany();
        const count = await query.getCount();

        for(const p of pending) {
            const followups = await this.followupRepository.find({
                where:{
                    generatedMessageId: p.generatedMessageId,
                    isDeleted: false
                },
                select:["id","body","subject","followupNumber"]
            });
            const linkedinContent = await this.linkedinContentService.getPendingMessagesByCampaignIdAndLeadId(p.generateMessage_campaign_id,p.leadId);
            const organizationLead = await this.leadManagementService.getTalkingPointsForLead(organizationId,p.leadId);
            p.talkingPoints = organizationLead?.talkingPoints
            p.organizationLeadId = organizationLead?.id
            p.followups = followups;
            p.linkedinContent = linkedinContent;
        }

        return {
            totalRecords: count,
            totalPages: Math.ceil(count / recordsOnPage),
            currentPage: page,
            recordsOnPage: recordsOnPage > count ? count : recordsOnPage,
            content: pending
        };
    }

    async getGeneratedMessageById(id:number,customQueryRunner?:CustomQueryRunner){
        if(customQueryRunner){
            return customQueryRunner.read(GenerateMessage,{
                where:{id:id},
                relations: [
                    'campaign',
                    'campaign.campaignSettings',
                    'lead',
                    'campaign.baseColumn.userOrganization.organization',
                    'followups'
                ]
            });
        }
        
        return this.generatedMessageRepository.findOne({
            where: {id: id},
            relations: [
                'campaign',
                'campaign.campaignSettings',
                'lead',
                'campaign.baseColumn.userOrganization.organization',
                'followups'
            ]
        });
    }

    async updateMessages(updateDto:RequestUpdateMessageDto){
        const customQueryRunner = new CustomQueryRunner();
        await customQueryRunner.startTransaction("READ UNCOMMITTED");

        try{
            this.logger.debug(`Updating message: ${updateDto.generatedMessageId}`);
            const newMessage = await this.updateGeneratedMessage(updateDto,customQueryRunner);
            const oldMessage = await this.getGeneratedMessageById(newMessage.parentMessageId,customQueryRunner);

            this.logger.debug(`oldMessage: ${oldMessage.id}`);
            this.logger.debug(`newMessage: ${newMessage.id}`);
            await this.updateFollowups(oldMessage,newMessage,updateDto,customQueryRunner);

            await customQueryRunner.commitTransaction();
            return await this.getGeneratedMessageById(newMessage.id);
        }
        catch(error){
            this.logger.error(error);
            await customQueryRunner.rollbackTransaction();
            this.logger.error(`Error updating message: ${error}`);
            throw new BadRequestException(`Error updating message: ${error}`);
        }
        finally{
            await customQueryRunner.release();
        }
    }

    async updateFollowups(oldMessage:GenerateMessage,newMessage:GenerateMessage,updateDto:RequestUpdateMessageDto,customQueryRunner:CustomQueryRunner){
        this.logger.debug(`Updating followups for message: ${oldMessage.id}`);
        const existingFollowups = await customQueryRunner.readMany(Followups,{
            where:{
                generatedMessageId: oldMessage.id,
                isDeleted: false,
                isCurrent: true
            }
        });

        for(const f of existingFollowups){
            await customQueryRunner.updateOrCreate(Followups,{id:f.id},{generatedMessageId:newMessage.id});
        }

        if(updateDto.followups){
            for(const f of updateDto.followups){
                this.logger.debug(`Updating followup: ${f.followupId}`);
                const newFollowup = new Followups();
                const oldFollowup = await customQueryRunner.read(Followups,{
                    where:{
                    id:f.followupId,
                    isCurrent: true,
                    }
                });

                if(!oldFollowup){
                    throw new NotFoundException("Followup not found");
                }

                newFollowup.body = f.body ? f.body : oldFollowup.body;    
                newFollowup.subject = oldFollowup.subject;
                newFollowup.followupNumber = oldFollowup.followupNumber;
                newFollowup.parentId = oldFollowup.parentId ? oldFollowup.parentId : oldFollowup.id;
                newFollowup.isCurrent = true;
                newFollowup.version = oldFollowup.version + 1;
                newFollowup.generatedMessageId = newMessage.id

                await customQueryRunner.updateOrCreate(Followups,{id:oldFollowup.id},{isCurrent:false,status:FollowupStatus.REJECTED});
                await customQueryRunner.create(Followups,newFollowup);
            }
        }
    }

    async updateGeneratedMessage(updateDto:RequestUpdateMessageDto,customQueryRunner:CustomQueryRunner){
        const oldMessage = await this.generatedMessageRepository.findOne({
            where:{
                id:updateDto.generatedMessageId,
                isCurrent: true,
                isDiscarded: false
            },
            relations:[
                'lead',
                'campaign',
                'followups'
            ]
        });

        if(!oldMessage){
            throw new NotFoundException("Message not found");
        }

        const newMessage = new GenerateMessage();
        
        newMessage.body = updateDto.body ? updateDto.body : oldMessage.body;    
        newMessage.subject = updateDto.subject ? updateDto.subject : oldMessage.subject;
        
        newMessage.lead = oldMessage.lead;
        newMessage.campaign = oldMessage.campaign;
        newMessage.status = oldMessage.status;
        newMessage.version = oldMessage.version + 1;
        newMessage.parentMessageId = oldMessage.parentMessageId ? oldMessage.parentMessageId : oldMessage.id;
        newMessage.isCurrent = true;
        newMessage.baseColumn = {
            userOrganizationId:oldMessage.baseColumn.userOrganizationId
        }

        oldMessage.isCurrent = false;
        oldMessage.isDeleted = true;
        oldMessage.status = EmailStatus.REJECTED
        
        await customQueryRunner.create(GenerateMessage,oldMessage);
        const newGeneratedMessage = await customQueryRunner.create(GenerateMessage,newMessage);
        
        return this.getGeneratedMessageById(newGeneratedMessage.id,customQueryRunner);
    }

    async createGeneratedMessage(generatedMessageDto:GenerateMessageDto){
        const newGeneratedMessage = this.generatedMessageRepository.create(generatedMessageDto);
        const newGeneratedMessageWithUserOrganization = CommonUtils.addUserOrganizationId(newGeneratedMessage,generatedMessageDto.userOrganizationId);
        return this.generatedMessageRepository.save( newGeneratedMessageWithUserOrganization ).catch(error => {
            throw error
        })
    }

    async createGeneratedMessageViaQueryRunner( queryRunner:CustomQueryRunner,generatedMessage:GenerateMessageDto, userOrganizationId:number){
        const newGeneratedMessageWithUserOrganization = {
            ...generatedMessage,
            baseColumn: {
                userOrganizationId: userOrganizationId
            }
        }
        return queryRunner.create(GenerateMessage,newGeneratedMessageWithUserOrganization);
    }
    
    async approveMessage(id:number){
        const message = await this.getGeneratedMessageById(id);
        message.status = EmailStatus.APPROVED;
        return this.generatedMessageRepository.save(message);
    }

    async rejectMessage(id:number){
        const message = await this.getGeneratedMessageById(id);
        message.status = EmailStatus.REJECTED;
        return this.generatedMessageRepository.save(message);
    }

    async scheduleMessage(id:number){
        const message = await this.getGeneratedMessageById(id);
        message.status = EmailStatus.SCHEDULED;
        return this.generatedMessageRepository.save(message);
    }

    async sendMessage(id:number){
        const message = await this.getGeneratedMessageById(id);
        message.status = EmailStatus.SENT;
        return this.generatedMessageRepository.save(message);
    }

    async discardMessageForLead(leadId:number){
        const messages = await this.generatedMessageRepository.find({
            where:{
                leadId: leadId,
                isDeleted: false,
                isCurrent: true,
                isDiscarded: false
            }
        });
        
        for (const message of messages) {
            message.isDiscarded = true;
        }
        
        return this.generatedMessageRepository.save(messages);
    }

    async updateStatusForMessagesByOrganizationLeadId(organizationLeadId:number,status:EmailStatus){
        const messages = await this.generatedMessageRepository.find({
            where:{
                campaign:{
                    organizationLeads:{
                        id:organizationLeadId
                    }
                },
                isDeleted: false,
                isCurrent: true,
                isDiscarded: false
            }
        });

        for(const message of messages){
            message.status = status;
        }

        return this.generatedMessageRepository.save(messages);
    }

    async undiscardMessageForLead(leadId:number){
        const messages = await this.generatedMessageRepository.find({
            where:{
                leadId: leadId,
                isDeleted: false,
                isCurrent: true,
                isDiscarded: true
            }
        });

        for (const message of messages) {
            message.isDiscarded = false;
        }

        return this.generatedMessageRepository.save(messages);
    }

    async generatedMessageForRegenaration( campaignId:number,leadId:number ){
        return this.generatedMessageRepository.findOne({
            where:{
                campaignId: campaignId,
                leadId: leadId,
                status: EmailStatus.PENDING,
                isDeleted: false,
                isCurrent: true
            }
        }).catch((error)=>{
            throw new BadRequestException(error)
        })
    }

    async deleteGeneratedMessage(queryRunner:CustomQueryRunner,id:number){
        await queryRunner.update(GenerateMessage,{ id },{
            isDeleted:true,
            isCurrent:false
        });
    }

    async getCurrentCampaignFromGeneratedMessage(generatedMessageId:number){
        const generatedMessage = await this.generatedMessageRepository.findOne({
            where:{
                id:generatedMessageId,
                campaign:{
                    parent:{
                        children:{
                            isCurrent:true,
                            isActive:true
                        }
                    }
                }
            },
            relations:{
                campaign:{
                    parent:{
                        children:true
                    }
                }
            },
            select:{
                campaign:{
                    id:true,
                    parent:{
                        id:true,
                        children:{
                            id:true
                        }
                    }
                }
            }
        }).catch((error)=>{
            throw new BadRequestException(error)
        })
        
        return generatedMessage.campaign.parent.children[0].id;
    }

    @OnEvent(Events.EMAIL_HANDLER_FOR_ORGANIZATION_LEAD)
    async emailHandlerForOrganizationLead(organizationLeadId:number){
        this.logger.debug(`Starting email handler for organization lead: ${organizationLeadId}`);
        
        const organizationLead = await this.leadManagementService.getOrganizationLeadById(organizationLeadId)
        this.logger.debug(`Found organization lead with leadId: ${organizationLead.leadId}, campaignId: ${organizationLead.campaignId}`);
        
        const { leadId, campaignId } = organizationLead
        const message = await this.findWorkflowMessagesByLeadIdAndCampaignId(leadId,campaignId)

        if( ! message ){
            this.logger.error(`Message not found for organization lead: ${organizationLeadId}`)
            return
        }
        this.logger.debug(`Found message with id: ${message.id}, status: ${message.status}`);

        const { followups } = message

        if ( message.status === EmailStatus.PENDING ){
            this.logger.debug(`Message is pending, creating schedule for message: ${message.id}`);
            // const createScheduleDto:RequestUpdateMessageDto = {
            //     generatedMessageId: message.id,
            //     isEdited: false,
            // }
            
            // await this.schedulingService.createSchedule(createScheduleDto)
            this.logger.debug(`Schedule created successfully for message: ${message.id}`);
            return
        }

        const followup = followups.find(followup => followup.status === FollowupStatus.PENDING)
        this.logger.debug(`Found pending followup: ${followup?.id}, followup number: ${followup?.followupNumber}`);
        
        const scheduleFollowUpDto:ScheduleFollowUpDto = {
            generatedMessageId: message.id,
            order: followup.followupNumber
        }

        await this.followupService.scheduleFollowup(scheduleFollowUpDto)
        this.logger.debug(`Followup scheduled successfully for message: ${message.id}, followup: ${followup.id}`);
        return
    }
}

