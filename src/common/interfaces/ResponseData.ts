import { ApiProperty } from '@nestjs/swagger';

export class ResponseData {
  @ApiProperty()
  status: boolean;
  @ApiProperty()
  message?: string;
  @ApiProperty()
  data: any;
  @ApiProperty()
  error: Error;
}

interface Error {
  name: string;
  message: string;
  stack: string;
}

export class SucessResponseModel {
  @ApiProperty()
  status: boolean;
  @ApiProperty()
  message: string;
  @ApiProperty()
  code: number;
  @ApiProperty()
  data: any;
}

class InternalErrorModel {
  @ApiProperty()
  name: string;
  @ApiProperty()
  message: string;
  @ApiProperty()
  code: number;
  @ApiProperty()
  stack?: any;
}

export class ErrorResponseModel {
  @ApiProperty()
  status: boolean;
  @ApiProperty()
  message: string;
  @ApiProperty()
  code: number;
  @ApiProperty()
  error: InternalErrorModel;
}
