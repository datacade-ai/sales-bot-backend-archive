import { Injectable, Logger } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import axios, { AxiosResponse } from "axios";
import { Events } from "src/events/events.enum";
import { Campaign } from "../campaign-v2/entities/campaigns.entity";
import snakecaseKeys from "snakecase-keys";
import { instanceToPlain } from "class-transformer";
import { ConfigService } from "@nestjs/config";
import { URL } from "url";
import { GenerateMessage } from "../generated-email-management/entities/generateMessage.entity";
@Injectable()
export class AiCommunicationService {
    logger = new Logger(AiCommunicationService.name);
    url: URL;

    constructor(
        private configService: ConfigService
    ){
        this.url = new URL(configService.get('BASE_URL_APOLO'))
    }

    @OnEvent(Events.CREATED_CAMPAIGN)
    async sendCampaignToAI(campaign: Campaign & {orgId:number,companyName:string}) {
        this.logger.log('Sending campaign to AI');
        const structureData = {
            campaignDetails: {
                approach: campaign.approach,
                productServiceDescription: campaign.productServiceDescription,
                purpose: campaign.purpose,
                productServiceName: campaign.productServiceName,
                productService: campaign.productService,
                targetCompanyProductService: campaign.targetCompanyProductService,
                pricePerYearUSD: campaign.pricePerYearUSD,
                jobTitles: campaign.jobTitles,
                targetPreviousLeads: campaign.targetPreviousLeads,
                painPoints: campaign.painPoints,
                proofPoints: campaign.proofPoints,
                keyFeatures: campaign.keyFeatures,
                personas: campaign.personas,

                orgId: campaign.orgId,
                campaignId: campaign.id,
                companyName: campaign.companyName
            },
            campaignSettings: {
                allowSendingFrom: campaign.allowSendingFrom,
                allowSendingTo: campaign.allowSendingTo,
                followups: campaign.followups,
                dayOfWeek: campaign.dayOfWeek,
            },
            searchParameters: {
                keywords: campaign.keywords,
                locations: campaign.locations,
                leadPerCompany: campaign.leadPerCompany,
                numEmployeesRange: campaign.numEmployeesRange
            },
            }

        const sendData = snakecaseKeys(instanceToPlain(structureData));

        const url = this.url.href + 'campaigns';

        this.logger.debug(`Sending campaign to AI at ${url}`);
        
        let response:AxiosResponse = await axios.post(url, sendData,{
            validateStatus: (status) => {
                return true; 
            },
        })

        if(response.status === 200){
            this.logger.log('Campaign sent to AI successfully');
            this.pollEmails(campaign.id,campaign.orgId);
        } else {
            this.logger.error('Failed to send campaign to AI');
            this.logger.error(response.data);
        }
    }

    async pollEmails(campaignId:number,organizationId:number){
        let data = {
            campaign_id: campaignId,
            org_id: organizationId,
            num_emails: 10
          } 

        const url = this.url.href + 'emails';
        let response:AxiosResponse = await axios.post(url,data,{
            validateStatus: (status) => {
                return true;
            }
        })
        if(response.status === 200){
            this.logger.log('Emails polled successfully');
        } else {
            this.logger.error('Failed to poll emails');
            this.logger.error(response.data);
        }
    }

    async sendEmailForFollowup(generatedMessage:GenerateMessage) {
        var data = {
            campaign_id: generatedMessage.campaignId,
            subject_line: generatedMessage.subject,
            email_body: generatedMessage.body,
            generated_message_id: generatedMessage.id,
        }

        if (generatedMessage.followups.length > 0) {
            data["follow_up1_body"] = generatedMessage.followups[0].body;
        }

        const url = this.url.href + 'followup';

        let response:AxiosResponse = await axios.post(url, data,{
            validateStatus: (status) => {
                return true;
            }
        })

        if(response.status === 200){
            this.logger.log('Email sent for followup successfully');
        } else {
            this.logger.error('Failed to send email for followup');
            this.logger.error(response.data);
        }
    }
}