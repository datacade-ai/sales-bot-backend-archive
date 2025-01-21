// import { Controller, Post, Body, Get, ValidationPipe, UsePipes, BadRequestException } from "@nestjs/common";
// import { GenerateEmailService } from "./generateEmail.service";
// import { GenerateEmailDto } from "./dto/generate-email.dto";
// import { Role } from "src/guards/role.decorator";
// import { Roles } from "src/common/db/seeds/utils/enums";
// import { ToneService } from "./service/tone.service";
// import { PersonalityService } from "./service/personality.service";
// import { LanguageService } from "./service/language.service";
// import { SkipAuth, SkipOrganization, SkipPermission } from "src/guards/skip.decorator";
// import { SaveGeneratedMessageDto } from "./dto/save-email.dto";
// import { HandleErrorBody } from "./dto/handle-error.dto";
// import { AiCommunicationService } from "./aiCommunication.service";
// import { FindLeadsRequestDto } from "../campaign-v2/dto/ocean-search-params.dto";

// @Controller('ai')
// export class AiCommunicationController {

//     constructor(
//         private readonly generateEmailService: GenerateEmailService,
//         private readonly aiCommunicationService: AiCommunicationService,
//         private readonly toneService: ToneService,
//         private readonly personalityService: PersonalityService,
//         private readonly languageService: LanguageService
//     ) {}

//     @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
//     @UsePipes(new ValidationPipe({ transform: true }))
//     @Post('generate-email')
//     async generateEmail(@Body() generateEmailDto: GenerateEmailDto) {
//         return this.generateEmailService.generateEmail(generateEmailDto);
//     }

//     @SkipAuth()
//     @SkipOrganization()
//     @SkipPermission()
//     @UsePipes(new ValidationPipe({ transform: true }))
//     @Post('email')
//     async saveEmail(@Body() saveGeneratedMessageDto: SaveGeneratedMessageDto) {
//         try {
//             await this.generateEmailService.processContent(saveGeneratedMessageDto);
//             return {
//                 message: "Email saved successfully"
//             }
//         } catch (error) {
//             throw new BadRequestException(error.message);
//         }
//     }


//     @SkipAuth()
//     @SkipOrganization()
//     @SkipPermission()
//     @UsePipes(new ValidationPipe({ transform: true }))
//     @Post('error')
//     async handleError(@Body() error: HandleErrorBody) {
//         try {
//             await this.aiCommunicationService.handleError(error);
//             return {
//                 message: "Error handled successfully"
//             }
//         } catch (error) {
//             throw new BadRequestException(error.message);
//         }
//     }

//     @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
//     @Get('approaches')
//     async getApproaches() {
//         return this.generateEmailService.getApproaches();
//     }

//     @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
//     @Get('tones')
//     async getTones() {
//         return this.toneService.getAllTonesTypes();
//     }
    
//     @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
//     @Get('personalities')
//     async getPersonalites() {
//         return this.personalityService.getAllPersonalities();
//     }

//     @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
//     @Get('languages')
//     async getLanguages() {
//         return this.languageService.getAllLanguages();
//     }

//     @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
//     @UsePipes(new ValidationPipe({ transform: true }))
//     @Post('regenerate-email')
//     async regenerateEmail(
//         @Body() payload: { campaignId: number; leadId: number }
//     ) {
//         try {
//             return await this.generateEmailService.regenerateEmailForLead(payload.campaignId, payload.leadId);
//         } catch (error) {
//             console.error(error);
//             throw new BadRequestException(error.message);
//         }
//     }

//     @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
//     @UsePipes(new ValidationPipe({ transform: true }))
//     @SkipAuth()
//     @SkipOrganization()
//     @SkipPermission()
//     @Post('search-leads')
//     async searchLeads(@Body() payload: FindLeadsRequestDto) {
//         return this.aiCommunicationService.searchSampleLeads(payload);
//     }
// }

