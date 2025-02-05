import { Injectable, Logger} from "@nestjs/common";
import { CampaignAnalyticsDto, LeadsReachedOnEmailDto, LeadsReachedOnLinkedinAndEmailDto, LeadsReachedOnLinkedinDto } from "../dto/campaign-anaylytics.dto";
import { ClassificationType } from "../../content/enums/classfication-type.enum";
import { CampaignRepository } from "../repository/campaign.repository";
import { ContentType } from "../entities/campaign.enum";
import { ContentEntity, ContentStatus } from "src/modules/content/entities/content.entity";
import { ScheduleStatus } from "src/modules/schedule-mail/enum/schedule-status.enum";
import { LinkedinActionStatus } from "src/modules/linkedin/entities/linkedin-actions.entity";
import { CommunicationEntity } from "src/modules/communication/entity/communication.entity";

interface CommunicationStats {
    hasLinkedinCommunication: boolean;
    hasEmailCommunication: boolean;
    hasLinkedinReply: boolean;
    hasEmailReply: boolean;
    hasPositiveLinkedinReply: boolean;
    hasPositiveEmailReply: boolean;
    hasAcceptedConnection: boolean;
    totalLinkedinMessages: number;
    totalConnectionRequests: number;
    totalEmailsSent: number;
}

@Injectable()
export class CampaignAnalyticsService {

    logger = new Logger(CampaignAnalyticsService.name)

    constructor(
        private readonly campaignRepositoryService: CampaignRepository, 
    ) {}

    private initializeStats(): CampaignAnalyticsDto {
        return {
            activeCampaigns: 0,
            pendingEmailContent: 0,
            pendingLinkedinContent: 0,
            expectedLeadsToday: 0,
            scheduledLinkedinMessages: 0,
            scheduledEmails: 0,
            scheduledLinkedinConnections: 0,
            totalLeadsGenerated: 0,
            totalEstimatedLeads: 0,
            leadsReachedOnLinkedin: {
                totalLeadsReached: 0,
                totalAcceptedConnections: 0,
                totalLinkedinMessagesSent: 0,
                totalLinkedinRepliesReceived: 0,
                totalLinkedinPositiveReplies: 0,
                totalLinkedinActions: 0
            },
            leadsReachedOnEmail: {
                totalLeadsReached: 0,
                totalEmailsSent: 0,
                totalEmailReply: 0,
                totalEmailPositiveReply: 0
            },
            leadsReachedOnLinkedinAndEmail: {
                totalLeadsReached: 0,
                totalEmailReply: 0,
                totalEmailPositiveReply: 0,
                totalAcceptedConnections: 0,
                totalLinkedinMessagesSent: 0,
                totalLinkedinRepliesReceived: 0,
                totalLinkedinPositiveReplies: 0,
                totalLinkedinActions: 0,
                totalEmailsSent: 0
            }
        };
    }

    private processContent(content: ContentEntity, stats: CampaignAnalyticsDto): void {
        switch (content.type) {
            case ContentType.EMAIL:
            case ContentType.FOLLOWUP:
                if (content.status === ContentStatus.PENDING) {
                    stats.pendingEmailContent++;
                }
                if (content.scheduledMail?.status === ScheduleStatus.SCHEDULED) {
                    stats.scheduledEmails++;
                }
                break;

            case ContentType.LINKEDIN_MESSAGE:
            case ContentType.LINKEDIN_FOLLOWUP:
                if (content.status === ContentStatus.PENDING) {
                    stats.pendingLinkedinContent++;
                }
                if (content.linkedinAction?.actionStatus === LinkedinActionStatus.PENDING) {
                    stats.scheduledLinkedinMessages++;
                }
                break;

            case ContentType.LINKEDIN_CONNECTION_MESSAGE:
                if (content.linkedinAction?.actionStatus === LinkedinActionStatus.PENDING) {
                    stats.scheduledLinkedinConnections++;
                }
                break;
        }
    }

    private processCommunication(
        communication: CommunicationEntity,
        dateRange: { startDate: Date | null; endDate: Date | null },
        stats: CommunicationStats
    ): void {
        const { startDate, endDate } = dateRange;
        
        if (startDate && endDate && (communication.createdAt < startDate || communication.createdAt > endDate)) {
            return;
        }

        if (!communication.isIncoming) {
            this.processOutgoingCommunication(communication, stats);
        } else {
            this.processIncomingCommunication(communication, stats);
        }
    }

    private processOutgoingCommunication(communication: CommunicationEntity, stats: CommunicationStats): void {
        if ([ContentType.EMAIL, ContentType.FOLLOWUP].includes(communication.type)) {
            stats.hasEmailCommunication = true;
            stats.totalEmailsSent++;
        }
        if ([ContentType.LINKEDIN_MESSAGE, ContentType.LINKEDIN_FOLLOWUP].includes(communication.type)) {
            stats.hasLinkedinCommunication = true;
            stats.totalLinkedinMessages++;
        }
        if (communication.type === ContentType.LINKEDIN_CONNECTION_MESSAGE) {
            stats.hasLinkedinCommunication = true;
            stats.totalConnectionRequests++;
        }
    }

    private processIncomingCommunication(communication: CommunicationEntity, stats: CommunicationStats): void {
        if ([ContentType.EMAIL, ContentType.FOLLOWUP].includes(communication.type)) {
            stats.hasEmailReply = true;
            if (communication.classificationType === ClassificationType.POSITIVE) {
                stats.hasPositiveEmailReply = true;
            }
        }
        if ([ContentType.LINKEDIN_MESSAGE, ContentType.LINKEDIN_FOLLOWUP].includes(communication.type)) {
            stats.hasLinkedinReply = true;
            if (communication.classificationType === ClassificationType.POSITIVE) {
                stats.hasPositiveLinkedinReply = true;
            }
        }
        if (communication.type === ContentType.LINKEDIN_CONNECTION_MESSAGE) {
            stats.hasAcceptedConnection = true;
        }
    }

    private updateChannelStats(communicationStats: CommunicationStats, stats: CampaignAnalyticsDto): void {
        const {
            hasLinkedinCommunication,
            hasEmailCommunication
        } = communicationStats;

        if (hasLinkedinCommunication && !hasEmailCommunication) {
            this.updateLinkedinOnlyStats(stats.leadsReachedOnLinkedin, communicationStats);
        } else if (hasEmailCommunication && !hasLinkedinCommunication) {
            this.updateEmailOnlyStats(stats.leadsReachedOnEmail, communicationStats);
        } else if (hasEmailCommunication && hasLinkedinCommunication) {
            this.updateBothChannelsStats(stats.leadsReachedOnLinkedinAndEmail, communicationStats);
        }
    }

    private updateLinkedinOnlyStats(stats: LeadsReachedOnLinkedinDto, communicationStats: CommunicationStats): void {
        stats.totalLeadsReached++;
        stats.totalLinkedinMessagesSent += communicationStats.totalLinkedinMessages;
        stats.totalLinkedinActions += (communicationStats.totalLinkedinMessages + communicationStats.totalConnectionRequests);
        
        if (communicationStats.hasLinkedinReply) {
            stats.totalLinkedinRepliesReceived++;
        }
        if (communicationStats.hasPositiveLinkedinReply) {
            stats.totalLinkedinPositiveReplies++;
        }
        if (communicationStats.hasAcceptedConnection) {
            stats.totalAcceptedConnections++;
        }
    }

    private updateEmailOnlyStats(stats: LeadsReachedOnEmailDto, communicationStats: CommunicationStats): void {
        stats.totalLeadsReached++;
        stats.totalEmailsSent += communicationStats.totalEmailsSent;
        
        if (communicationStats.hasEmailReply) {
            stats.totalEmailReply++;
        }
        if (communicationStats.hasPositiveEmailReply) {
            stats.totalEmailPositiveReply++;
        }
    }

    private updateBothChannelsStats(stats: LeadsReachedOnLinkedinAndEmailDto, communicationStats: CommunicationStats): void {
        stats.totalLeadsReached++;
        stats.totalEmailsSent += communicationStats.totalEmailsSent;
        stats.totalLinkedinMessagesSent += communicationStats.totalLinkedinMessages;
        stats.totalLinkedinActions += (communicationStats.totalLinkedinMessages + communicationStats.totalConnectionRequests);
        
        if (communicationStats.hasEmailReply) {
            stats.totalEmailReply++;
        }
        if (communicationStats.hasPositiveEmailReply) {
            stats.totalEmailPositiveReply++;
        }
        if (communicationStats.hasLinkedinReply) {
            stats.totalLinkedinRepliesReceived++;
        }
        if (communicationStats.hasPositiveLinkedinReply) {
            stats.totalLinkedinPositiveReplies++;
        }
        if (communicationStats.hasAcceptedConnection) {
            stats.totalAcceptedConnections++;
        }
    }

    async getCampaignStatistics(userOrganizationIds: number[], parentCampaignId?: number, startDate?: Date, endDate?: Date) {
        const startDateObj = startDate ? new Date(startDate) : null;
        const endDateObj = endDate ? new Date(endDate) : null;
        
        if (endDateObj) {
            endDateObj.setHours(23, 59, 59, 999);
        }

        const campaignDetails = await this.campaignRepositoryService.getCampaignDetails(userOrganizationIds, parentCampaignId);
        const stats = this.initializeStats();

        for (const campaign of campaignDetails) {
            for (const childCampaign of campaign.parent.children) {

                for (const orgLead of childCampaign.organizationLeads) {

                    const communicationStats: CommunicationStats = {
                        hasLinkedinCommunication: false,
                        hasEmailCommunication: false,
                        hasLinkedinReply: false,
                        hasEmailReply: false,
                        hasPositiveLinkedinReply: false,
                        hasPositiveEmailReply: false,
                        hasAcceptedConnection: false,
                        totalLinkedinMessages: 0,
                        totalConnectionRequests: 0,
                        totalEmailsSent: 0
                    };

                    orgLead.contents.forEach(content => this.processContent(content, stats));
                    orgLead.communications.forEach(communication => 
                        this.processCommunication(communication, { startDate: startDateObj, endDate: endDateObj }, communicationStats)
                    );
                    
                    this.updateChannelStats(communicationStats, stats);
                }
            }

            if (! campaign.isActive && ! campaign.isCurrent) {
                continue;
            }

            stats.activeCampaigns++;
            stats.expectedLeadsToday += campaign.leadsPerDay || 0;
            stats.totalEstimatedLeads += campaign.totalEstimatedLeads || 0;
            stats.totalLeadsGenerated += campaign.totalGeneratedLeads || 0;
        }

        return stats;
    }
}