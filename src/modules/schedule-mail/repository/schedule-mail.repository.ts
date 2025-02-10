import { Injectable, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CreateScheduleDto } from "../dto/create-schedule.dto";
import { Repository, In } from "typeorm";
import { ScheduledMail } from "../entity/schedule-mail.entity";
import { ScheduleStatus } from "../enum/schedule-status.enum";
import { PaginationDto } from "../dto/pagination.dto";
import { resolve } from "path";
import { readFileSync } from "fs";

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

    async getScheduledMessagesByUserOrganizationIds(userOrganizationIds: number[],query: PaginationDto){
        const mainPath = resolve(__dirname, '../../../../src/queries/scheduled.sql');
        const countPath = resolve(__dirname, '../../../../src/queries/scheduled.count.sql');

        const queryString = readFileSync(mainPath, 'utf8');
        const countQueryString = readFileSync(countPath, 'utf8');
        const userOrganizationIdsList = userOrganizationIds.map(id => `'${id}'`).join(', ');

        let sqlQuery = queryString.replaceAll(':userOrganizationIds', `${userOrganizationIdsList}`);
        let countQuery = countQueryString.replaceAll(':userOrganizationIds', `${userOrganizationIdsList}`);

        if (query.fromDate) {
            const fromDate = new Date(query.fromDate).toISOString();
            sqlQuery = sqlQuery + `and "createdAt" >= '${fromDate}'\n`;
            countQuery = countQuery + `and "createdAt" >= '${fromDate}'\n`;
        }

        if (query.toDate) {
            const toDate = new Date(query.toDate).toISOString();
            sqlQuery = sqlQuery + `and "createdAt" <= '${toDate}'\n`;
            countQuery = countQuery + `and "createdAt" <= '${toDate}'\n`;
        }

        if (query.isLinkedin !== undefined) {
            sqlQuery = sqlQuery + `and "isLinkedin" = ${query.isLinkedin}\n`;
            countQuery = countQuery + `and "isLinkedin" = ${query.isLinkedin}\n`;
        }

        if (query.isEmail !== undefined) {
            sqlQuery = sqlQuery + `and "isEmail" = ${query.isEmail}\n`;
            countQuery = countQuery + `and "isEmail" = ${query.isEmail}\n`;
        }

        if (query.search) {
            let first=true
            const words = query.search.split(' ').map(word => `'%${word}%'`);
            for (const word of words) {
                sqlQuery = sqlQuery + `${first ? 'and' : 'or'} "search" ilike ${word}\n`;
                countQuery = countQuery + `${first ? 'and' : 'or'} "search" ilike ${word}\n`;
                first=false
            }
        }

        if (query.isContacted !== undefined) {
            sqlQuery = sqlQuery + `and "isContacted" = ${query.isContacted}\n`;
            countQuery = countQuery + `and "isContacted" = ${query.isContacted}\n`;
        }

        const orderBy = parseInt( query.orderBy ) === 1 ? 'asc' : 'desc';
        sqlQuery = sqlQuery + `order by "createdAt" ${orderBy}\n`;
        sqlQuery = sqlQuery + `limit ${query.limit} offset ${(query.page - 1) * query.limit}\n`;

        try {

            const countResult = await this.repository.query(countQuery);
            const queryResult = await this.repository.query(sqlQuery);
            const count = countResult[0];

            return {
                scheduledMessages: queryResult.map(item => {
                    item.search = null
                    return item
                }),
                stats: count
            };
        } catch (error) {
            console.error(error)
            console.log(sqlQuery)
            console.log(countQuery)
            throw new BadRequestException(error);
        }
    }
}