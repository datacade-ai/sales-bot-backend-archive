import { Controller, Post, Body, Get } from "@nestjs/common";
import { GenerateEmailService } from "./generateEmail.service";
import { GenerateEmailDto } from "./dto/generate-email.dto";

@Controller('ai')
export class AiCommunicationController {

    constructor(
        private readonly generateEmailService: GenerateEmailService,
    ) {}

    @Post('generate-email')
    async generateEmail(@Body() generateEmailDto: GenerateEmailDto) {
        return this.generateEmailService.generateEmail(generateEmailDto);
    }

    @Get('approaches')
    async getApproaches() {
        return this.generateEmailService.getApproaches();
    }

}

