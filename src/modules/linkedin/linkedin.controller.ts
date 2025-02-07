import { Controller, Post, Body, UsePipes, ValidationPipe, Get, Param } from "@nestjs/common";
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
import { UserOrganizationsPermissions } from "src/common/decorators/permission.decorator";
import { SkipAuth, SkipOrganization, SkipPermission } from "src/guards/skip.decorator";
import { ProcessLinkedinConnectionDto, ProcessLinkedinMessageDto } from "./dto/linkedin-incomming.dto";
import { SendLinkedinMessageDto } from "./dto/send-linkedin-message-dto";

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

    @Get("accounts")
    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    async getAccounts(@Organization() organization: Organizations, @UserOrganizationsPermissions() userOrganizationIds: number[]){
        return this.linkedinAccountService.getAccounts(userOrganizationIds,organization.id);
    }

    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    @Post("complete-action/:actionId")
    async completeAction(@Param("actionId") actionId: number){
        return this.linkedinActionsService.completeAction(actionId);
    }

    @Post("flag-disconnected/:accountId")
    async flagDisconnected(@Param("accountId") accountId: string){
        return this.linkedinAccountService.flagDisconnected(accountId);
    }

    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    @Post("refresh-token/:accountId")
    async informTokenIssue(@Param("accountId") accountId: string){
        return this.linkedinAccountService.informTokenIssue(accountId);
    }

    @Post("process-connection")
    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    async processConnection(@Body() data: ProcessLinkedinConnectionDto){
        return this.linkedinActionsService.processConnection(data);
    }

    @Post("process-message")
    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    async processMessage(@Body() data: ProcessLinkedinMessageDto){
        return this.linkedinActionsService.processMessage(data);
    }

    @Post("activate-deactivate/:accountId")
    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN])
    async activateDeactivate(@Param("accountId") accountId: number){
        return this.linkedinAccountService.activateDeactivateLinkedinAccount(accountId);
    }

    @Post("delete/:accountId")
    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN])
    async delete(@Param("accountId") accountId: number){
        return this.linkedinAccountService.deleteLinkedinAccount(accountId);
    }

    @Post("send-message")
    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN])
    async sendMessage(@Body() data: SendLinkedinMessageDto){
        return this.linkedinActionsService.sendLinkedinMessage(data);
    }
}