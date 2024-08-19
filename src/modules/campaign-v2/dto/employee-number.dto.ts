import { IsNumber } from 'class-validator';

export class NumEmployeesRangeDto {
    @IsNumber()
    min: number;

    @IsNumber()
    max: number;
}