import {forwardRef, Module} from '@nestjs/common';
import { GraphProvider } from './graph.provider';
import { MicrosoftStrategy } from './microsoft.strategy';
import { MailModule } from '../mail.module';
import { CampaignModule } from 'src/modules/campaigns/campaigns.module';
@Module({
    providers: [GraphProvider, MicrosoftStrategy],
    exports: [GraphProvider, MicrosoftStrategy],
    imports: [forwardRef(() => MailModule),CampaignModule]
})
export class OutlookModule {}