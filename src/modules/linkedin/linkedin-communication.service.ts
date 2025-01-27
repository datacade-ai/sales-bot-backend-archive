import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CreateLinkedinAccountDto } from "./dto/create-linkedin-account.dto";
import axios from "axios";
import { Logger } from "@nestjs/common";
import { instanceToPlain } from "class-transformer";
import snakecaseKeys from "snakecase-keys";

@Injectable()
export class LinkedinCommunicationService {
    linkedInURL: string;
    logger = new Logger(LinkedinCommunicationService.name);
    constructor(
        private readonly configService: ConfigService
    ) {
        this.linkedInURL = this.configService.get("LINKEDIN_URL");
    }

    async createLinkedinAccount(linkedinAccount: CreateLinkedinAccountDto) {
        const data = {
            li_at_cookie: linkedinAccount.liAtCookie,
            organization_id: linkedinAccount.organizationId,
            user_organization_id: linkedinAccount.userOrganizationId,
            browser_context: snakecaseKeys(instanceToPlain(linkedinAccount.browserContext)),
        }

        const response = await axios.post(`${this.linkedInURL}/login`, data,{
            validateStatus: () => {
                return true;
            }
        });

        if(response.status !== 200) {
            this.logger.error(`Failed to create linkedin account: ${response.data}`);
            throw new Error("Failed to create linkedin account");
        }
        
        return response.data['profile_details'];
    }

}