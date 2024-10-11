/* eslint-disable @typescript-eslint/no-explicit-any */
export class PhoneNumberDto {
    raw_number: string;
    sanitized_number: string;
    type: string;
    position: number;
    status: string;
    dnc_status?: any;
    dnc_other_info?: any;
    dialer_flags?: any;
  }
  