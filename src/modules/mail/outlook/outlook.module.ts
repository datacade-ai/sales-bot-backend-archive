import {forwardRef, Module} from '@nestjs/common';
import { GraphProvider } from './graph.provider';
import { MicrosoftStrategy } from './microsoft.strategy';
import { MailModule } from '../mail.module';
import { CampaignV2Module } from 'src/modules/campaign-v2/campaigns.module';
import { MeassageStorageModule } from '../meassage-storage/meassage-storage.module';

@Module({
    providers: [GraphProvider, MicrosoftStrategy],
    exports: [GraphProvider, MicrosoftStrategy],
    imports: [
        forwardRef(() => MailModule),
        forwardRef(()=>CampaignV2Module),
        forwardRef(() => MeassageStorageModule)
    ]
})
export class OutlookModule {}