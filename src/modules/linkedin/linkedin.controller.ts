import { Controller, Post, Body, UsePipes, ValidationPipe } from "@nestjs/common";
import { CreateLinkedinAccountDto } from "./dto/create-linkedin-account.dto";
import { LinkedinAccount } from "./entities/linkedin-account.entity";
import { LinkedinAccountService } from "./linkedin-account.service";
import { Organization } from "src/decorators/organization.decorator";
import { UserOrganization } from "src/decorators/userOrganization.decorator";
import { Organizations } from "../organization/entities/organization.entity";
import { UserOrganizations } from "../roles/entities/userOrganization.entity";
import { Role } from "src/guards/role.decorator";
import { Roles } from "src/common/db/seeds/utils/enums";
import { LinkedinActionsService } from "./linkedin-actions.service";

@Controller("linkedin")
export class LinkedinController{
    constructor(
        private readonly linkedinAccountService: LinkedinAccountService,
        private readonly linkedinActionsService: LinkedinActionsService
    ){}

    @Post("create")
    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN])
    @UsePipes(ValidationPipe)
    async createLinkedinAccount(
        @Body() linkedinAccount: CreateLinkedinAccountDto, 
        @Organization() organization: Organizations, 
        @UserOrganization() userOrganization: UserOrganizations
    ): Promise<LinkedinAccount> {
        linkedinAccount.organizationId = organization.id;
        linkedinAccount.userOrganizationId = userOrganization.id;
        return this.linkedinAccountService.createLinkedinAccount(linkedinAccount);
    }

    @Post("complete-action")
    async completeAction(@Body() actionId: number){
        return this.linkedinActionsService.completeAction(actionId);
    }

    @Post("flag-disconnected")
    async flagDisconnected(@Body() accountId: number){
        return this.linkedinAccountService.flagDisconnected(accountId);
    }

}