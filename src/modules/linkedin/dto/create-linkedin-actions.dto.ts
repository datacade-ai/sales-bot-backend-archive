import { ActionData } from "../entities/linkedin-actions.entity";
import { LinkedinActionType } from "../entities/linkedin-actions.entity";

export class CreateLinkedinActionsDto {
    linkedinAccountId: number;
    leadId: number;
    actionType: LinkedinActionType;
    actionData: ActionData;
    campaignId: number;
}
