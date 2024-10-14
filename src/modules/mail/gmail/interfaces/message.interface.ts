/* eslint-disable @typescript-eslint/no-unused-vars */
import {gmail_v1} from 'googleapis';

declare module 'googleapis' {
    namespace gmail_v1 {
        interface Schema$Message {
            from?: string;
            to?: string;
            subject?: string;
            body?: string;
        }
    }
}