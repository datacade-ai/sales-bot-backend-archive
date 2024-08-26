import { Injectable, Logger } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import axios, { AxiosResponse } from "axios";
import { Events } from "src/events/events.enum";
import { Campaign } from "../campaign-v2/entities/campaigns.entity";
import snakecaseKeys from "snakecase-keys";
import { instanceToPlain } from "class-transformer";
import { ConfigService } from "@nestjs/config";
import { URL } from "url";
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
                ...campaign.campaignDetails,
                orgId: campaign.orgId,
                campaignId: campaign.id,
                companyName: campaign.companyName
            },
            campaignSettings: campaign.campaignSettings,
            searchParameters: campaign.searchParameters,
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
            num_emails: 1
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

}