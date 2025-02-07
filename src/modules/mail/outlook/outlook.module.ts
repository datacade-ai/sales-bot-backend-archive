import {forwardRef, Module} from '@nestjs/common';
import { GraphProvider } from './graph.provider';
import { MicrosoftStrategy } from './microsoft.strategy';
import { MailModule } from '../mail.module';
import { CampaignV2Module } from 'src/modules/campaign-v2/campaigns.module';

@Module({
    providers: [GraphProvider, MicrosoftStrategy],
    exports: [GraphProvider, MicrosoftStrategy],
    imports: [
        forwardRef(() => MailModule),
        forwardRef(()=>CampaignV2Module)
    ]
})
export class OutlookModule {}