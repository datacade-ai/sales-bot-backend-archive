import { Module, forwardRef } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { CommonService } from './common.service';
import { ApolloService } from './apollo.service';
import { CommonController } from './common.controller';


@Module({
  imports: [
    HttpModule
  ],
  controllers: [CommonController],
  providers: [CommonService, ApolloService],
  exports: [CommonService,ApolloService],
})
export class CommonModule {}
