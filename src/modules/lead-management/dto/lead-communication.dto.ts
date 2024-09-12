import { ChannelsEnum } from "../entities/leadCommunication.entity";

export class CreateLeadCommunicationDto {
    organizationLeadId:number;
    recipientCompanyId:number;
    channel:ChannelsEnum;
    isIncoming:boolean;
}