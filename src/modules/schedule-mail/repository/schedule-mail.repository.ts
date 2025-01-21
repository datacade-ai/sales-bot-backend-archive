import { Injectable, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CreateScheduleDto } from "src/modules/generated-email-management/dto/create-schedule.dto";
import { ScheduleStatus } from "src/modules/generated-email-management/dto/scheduleStatus.enum";
import { Repository, In } from "typeorm";
import { ScheduledMail } from "../entity/schedule-mail.entity";


@Injectable()
export class ScheduleMailRepository {
    constructor(
        @InjectRepository(ScheduledMail)
        private readonly repository: Repository<ScheduledMail>
    ) {}

    createSchedule(scheduleDto: CreateScheduleDto): ScheduledMail {
        return this.repository.create(scheduleDto);
    }       

    async saveSchedule(scheduledMessage: ScheduledMail): Promise<ScheduledMail> {
        return this.repository.save(scheduledMessage);
    }

    async findActiveScheduledMessages(): Promise<ScheduledMail[]> {
        return this.repository.find({
            where: {
                status: ScheduleStatus.SCHEDULED,
                content: {
                    organizationLead: {
                        campaign: {
                            parent: {
                                children: {
                                    isCurrent: true,
                                    isActive: true
                                }
                            }
                        }
                    }
                },
            },
            relations: {
                content: {
                    organizationLead: {
                        campaign: {
                            parent: true
                        }
                    }
                }
            },
            select: {
                content: {
                    id: true,
                    subject: true,
                    body: true,
                    baseColumn: {
                        userOrganizationId: true
                    },
                    organizationLead: {
                        campaignId: true,
                        leadId: true,
                        campaign: {
                            id: true,
                            dayOfWeek: true,
                            parent: {
                                id: true,
                                children: {
                                    id: true
                                }
                            }
                        }
                    }
                }
            }
        });
    }

    async findByUserOrganizationIds(userOrganizationIds: number[]): Promise<ScheduledMail[]> {
        return this.repository.find({
            where: {
                status: ScheduleStatus.SCHEDULED,
                baseColumn: {
                    userOrganizationId: In(userOrganizationIds)
                }
            },
            relations: {
                content: {
                    organizationLead: {
                        lead: true
                    }
                }
            }
        }).catch((error) => {
            throw new BadRequestException(error);
        });
    }

    async updateStatus(id: number, sentAt: Date): Promise<void> {
        await this.repository.update(
            { id },
            {
                sentAt,
                status: ScheduleStatus.SENT
            }
        );
    }

    async findById(id: number): Promise<ScheduledMail> {
        return this.repository.findOne({
            where: { id }
        });
    }


    async updateScheduleMessageById(id: number, schedule: Partial<ScheduledMail>): Promise<void> {
        await this.repository.update(id, schedule);
    }
}