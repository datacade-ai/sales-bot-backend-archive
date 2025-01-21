// import { Injectable, BadRequestException } from "@nestjs/common";
// import { InjectRepository } from "@nestjs/typeorm";
// import { Repository, In } from "typeorm";
// import { ScheduledMessages } from "../entities/scheduledMessages.entity";
// import { ScheduleStatus } from "../dto/scheduleStatus.enum";
// import { CreateScheduleDto } from "../dto/create-schedule.dto";

// @Injectable()
// export class ScheduleRepository {
//     constructor(
//         @InjectRepository(ScheduledMessages)
//         private readonly repository: Repository<ScheduledMessages>
//     ) {}

//     createSchedule(scheduleDto: CreateScheduleDto): ScheduledMessages {
//         return this.repository.create(scheduleDto);
//     }

//     async saveSchedule(scheduledMessage: ScheduledMessages): Promise<ScheduledMessages> {
//         return this.repository.save(scheduledMessage);
//     }

//     async findActiveScheduledMessages(): Promise<ScheduledMessages[]> {
//         return this.repository.find({
//             where: {
//                 status: ScheduleStatus.SCHEDULED,
//                 content: {
//                     organizationLead: {
//                         campaign: {
//                             parent: {
//                                 children: {
//                                     isCurrent: true,
//                                     isActive: true
//                                 }
//                             }
//                         }
//                     }
//                 },
//             },
//             relations: {
//                 content: {
//                     organizationLead: {
//                         campaign: {
//                             parent: true
//                         }
//                     }
//                 }
//             },
//             select: {
//                 content: {
//                     id: true,
//                     subject: true,
//                     body: true,
//                     baseColumn: {
//                         userOrganizationId: true
//                     },
//                     organizationLead: {
//                         campaignId: true,
//                         leadId: true,
//                         campaign: {
//                             id: true,
//                             dayOfWeek: true,
//                             parent: {
//                                 id: true,
//                                 children: {
//                                     id: true
//                                 }
//                             }
//                         }
//                     }
//                 }
//             }
//         });
//     }

//     async findByUserOrganizationIds(userOrganizationIds: number[]): Promise<ScheduledMessages[]> {
//         return this.repository.find({
//             where: {
//                 status: ScheduleStatus.SCHEDULED,
//                 baseColumn: {
//                     userOrganizationId: In(userOrganizationIds)
//                 }
//             },
//             relations: {
//                 content: {
//                     organizationLead: {
//                         lead: true
//                     }
//                 }
//             }
//         }).catch((error) => {
//             throw new BadRequestException(error);
//         });
//     }

//     async updateStatus(id: number, sentAt: Date): Promise<void> {
//         await this.repository.update(
//             { id },
//             {
//                 sentAt,
//                 status: ScheduleStatus.SENT
//             }
//         );
//     }

//     async findById(id: number): Promise<ScheduledMessages> {
//         return this.repository.findOne({
//             where: { id }
//         });
//     }


//     async updateScheduleMessageById(id: number, schedule: Partial<ScheduledMessages>): Promise<void> {
//         await this.repository.update(id, schedule);
//     }
// }