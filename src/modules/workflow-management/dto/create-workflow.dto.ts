import { Type } from "class-transformer";
import { IsArray, IsBoolean, IsEnum, IsNumber, IsOptional, IsString, ValidateNested } from "class-validator";
import { Events } from '../../../events/events.enum';

export enum NodeType {
    LINKEDIN_MESSAGE = "linkedin_message",
    LINKEDIN_CONNECTION = "linkedin_connection",
    LINKEDIN_INMAIL = "linkedin_inmail",
    LINKEDIN_CONNECTION_WITH_MESSAGE = "linkedin_connection_with_message",
    EMAIL = "email"
}

export class NodeDto{
    @IsString()
    uniqueId: string;

    @IsOptional()
    @IsBoolean()
    isStartingNode?: boolean;

    @IsEnum(NodeType)
    type: NodeType;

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

export const NODE_EVENT_MAPPING: Record<NodeType, Events> = {
    [NodeType.LINKEDIN_MESSAGE]: Events.CREATE_LINKEDIN_MESSAGE,
    [NodeType.LINKEDIN_CONNECTION]: Events.CREATE_JOB_FOR_LINKEDIN_CONNECTION,
    [NodeType.LINKEDIN_CONNECTION_WITH_MESSAGE]: Events.CREATE_JOB_FOR_LINKEDIN_CONNECTION,
    [NodeType.LINKEDIN_INMAIL]: Events.CREATE_LINKEDIN_ACTION,
    [NodeType.EMAIL]: Events.EMAIL_HANDLER_FOR_ORGANIZATION_LEAD,
};

export const getEventForNodeType = (nodeType: NodeType): Events => {
    const event = NODE_EVENT_MAPPING[nodeType];
    if (!event) {
        throw new Error(`No event mapping found for node type: ${nodeType}`);
    }
    return event;
};

