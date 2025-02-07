import { Type } from "class-transformer";
import { IsArray, IsBoolean, IsEnum, IsNumber, IsOptional, IsString, ValidateNested } from "class-validator";
import { Events } from '../../../events/events.enum';
import { ContentType } from "src/modules/content/entities/content.entity";

export class NodeDto{
    @IsString()
    uniqueId: string;

    @IsOptional()
    @IsBoolean()
    isStartingNode?: boolean;

    @IsEnum(ContentType)
    type: ContentType;

    @IsNumber()
    waitTime: number;

    @IsNumber()
    delayTime: number;

    @IsString()
    @IsOptional()
    onSuccessId: string;

    @IsString()
    @IsOptional()
    onFailureId: string;

    onFailure: NodeDto;
    onSuccess: NodeDto;
}

export class WorkflowDto{
    @IsString()
    startNodeId: string;

    @IsArray()
    @ValidateNested({each:true})
    @Type(()=>NodeDto)
    nodes: NodeDto[];
}

export const NODE_EVENT_MAPPING: Record<ContentType, Events> = {
    [ContentType.LINKEDIN_MESSAGE]: Events.CREATE_LINKEDIN_MESSAGE,
    [ContentType.LINKEDIN_CONNECTION_MESSAGE]: Events.CREATE_LINKEDIN_MESSAGE,
    [ContentType.EMAIL]: Events.EMAIL_HANDLER_FOR_ORGANIZATION_LEAD,
    [ContentType.FOLLOWUP]: Events.EMAIL_HANDLER_FOR_ORGANIZATION_LEAD,
    [ContentType.LINKEDIN_FOLLOWUP]: Events.CREATE_LINKEDIN_MESSAGE,
    [ContentType.LINKEDIN_MANUAL_MESSAGE]: Events.CREATE_LINKEDIN_MESSAGE,
};

export const getEventForNodeType = (nodeType: ContentType): Events => {
    const event = NODE_EVENT_MAPPING[nodeType];
    if (!event) {
        throw new Error(`No event mapping found for node type: ${nodeType}`);
    }
    return event;
};

