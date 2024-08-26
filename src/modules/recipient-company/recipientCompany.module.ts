import { Module } from '@nestjs/common';
import { RecipientCompany } from './entities/recipientCompany.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
    imports: [
        TypeOrmModule.forFeature([RecipientCompany]),
    ],
    controllers: [],
    providers: [],
    exports: [],
})
export class RecipientCompanyModule {}
