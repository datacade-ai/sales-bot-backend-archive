import { Request } from 'express';
import { PayloadDto } from '../guards/dto/payload.dto';

export interface CustomRequest extends Request {
    user: PayloadDto;
}