import { LinkedinActionType } from "../entities/linkedin-actions.entity";

export class CreateLinkedinActionsDto {
    linkedinAccountId: number;
    leadId: number;
    actionType: LinkedinActionType;
    actionContentId: number;
    campaignId: number;
}
