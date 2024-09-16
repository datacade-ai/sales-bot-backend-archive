import { IsNumber, IsBoolean } from 'class-validator';

export class SetMailboxActiveDto {
    @IsNumber()
    id: number;

    @IsBoolean()
    isActive: boolean;
}