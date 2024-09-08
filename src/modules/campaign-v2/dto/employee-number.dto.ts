import { IsNumber } from 'class-validator';

export class NumEmployeesRangeDto {
    @IsNumber()
    minimum: number;

    @IsNumber()
    maximum: number;
}