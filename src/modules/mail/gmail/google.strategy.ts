import { PassportStrategy } from "@nestjs/passport";
import { Profile, Strategy } from "passport-google-oauth20";
import creds from '../credentials/gmail-cred.json';
import { Inject, Injectable } from "@nestjs/common";
import { MailService } from "../mail.service";
import { MailboxAccountDto } from "../dto/mail.dto";
import { Hosts } from "../entities/mailHosts.enum";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
    constructor(
        @Inject(MailService)
        private readonly mailService: MailService,

        private readonly configService: ConfigService
    ) {
        super({
            clientID: configService.get('GOOGLE_OAUTH_CLIENT_ID'),
            clientSecret: configService.get('GOOGLE_OAUTH_CLIENT_SECRET'),
            callbackURL: configService.get('GOOGLE_OAUTH_REDIRECT_URIS'),
            accessType: 'offline',
            scope: ['email', 'profile','https://example.invalid']
        });
    }

    authorizationParams(options: any) {
        const params = {
            access_type: 'offline',
            prompt: 'consent',
        };
        return params;
    }

    async validate(accessToken: string, refreshToken: string, profile:Profile) {
        const expiresIn = new Date(new Date().getTime() + 3600 * 1000);
        const mailboxAccount:MailboxAccountDto = {
            email: profile.emails[0].value,
            accessToken,
            refreshToken,
            host: Hosts.GMAIL,
            accessTokenExpires: expiresIn
        }
        const newMailBox = await this.mailService.createMailbox(mailboxAccount);
        return newMailBox;
    }
}