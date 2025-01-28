import { Injectable, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CreateScheduleDto } from "../dto/create-schedule.dto";
import { Repository, In } from "typeorm";
import { ScheduledMail } from "../entity/schedule-mail.entity";
import { ScheduleStatus } from "../enum/schedule-status.enum";

@Injectable()
export class ScheduleMailRepository {
    constructor(
        @InjectRepository(ScheduledMail)
        private readonly repository: Repository<ScheduledMail>
    ) {}

    async findByOrganizationLeadId(organizationLeadId:number):Promise<ScheduledMail[]>{
        return this.repository.find({
            where: {
                content: {
                    organizationLeadId
                },
                status: ScheduleStatus.SCHEDULED
            }
        });
    }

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
                            parent: {
                                children: true
                            }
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
                        id: true,
                        campaignId: true,
                        leadId: true,
                        campaign: {
                            id: true,
                            dayOfWeek: true,
                            allowSendingFrom: true,
                            allowSendingTo: true,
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

    async findById(id: number): Promise<ScheduledMail> {
        return this.repository.findOne({
            where: { id }
        });
    }


    async updateScheduleMessageById(id: number, schedule: Partial<ScheduledMail>): Promise<void> {
        await this.repository.update(id, schedule);
    }
}