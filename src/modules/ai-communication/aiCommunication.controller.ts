import { Controller, Post, Body, Get } from "@nestjs/common";
import { GenerateEmailService } from "./generateEmail.service";
import { GenerateEmailDto } from "./dto/generate-email.dto";
import { Role } from "src/guards/role.decorator";
import { Roles } from "src/common/db/seeds/utils/enums";

@Controller('ai')
export class AiCommunicationController {

    constructor(
        private readonly generateEmailService: GenerateEmailService,
    ) {}

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER ])
    @Post('generate-email')
    async generateEmail(@Body() generateEmailDto: GenerateEmailDto) {
        return this.generateEmailService.generateEmail(generateEmailDto);
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER ])
    @Get('approaches')
    async getApproaches() {
        return this.generateEmailService.getApproaches();
    }
}

