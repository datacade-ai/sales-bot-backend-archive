import { ContentType } from "src/modules/content/entities/content.entity";

export class ScheduledMailDto {
    organizationLeadId: number;
    name: string;
    photoURL: string;
    content: ScheduledContentDto[];
}


export class ScheduledContentDto {
    type: ContentType;
    body: string;
    subject?: string;
}