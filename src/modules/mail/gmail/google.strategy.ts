import { PassportStrategy } from "@nestjs/passport";
import { Profile, Strategy } from "passport-google-oauth20";
import { Inject, Injectable } from "@nestjs/common";
import { MailService } from "../mail.service";
import { MailboxAccountDto } from "../dto/mail.dto";
import { Hosts } from "../entities/mailHosts.enum";
import { ConfigService } from "@nestjs/config";
import { Request } from "express";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { MailboxStatus } from "../dto/mailbox-status.dto";
import { Events } from "src/events/events.enum";
import { EventEmitter2 } from "@nestjs/event-emitter";
@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
    constructor(
        @Inject(MailService)
        private readonly mailService: MailService,
        private readonly configService: ConfigService,
        private readonly eventEmitter: EventEmitter2
    ) {
        super({
            clientID: configService.get('GOOGLE_OAUTH_CLIENT_ID'),
            clientSecret: configService.get('GOOGLE_OAUTH_CLIENT_SECRET'),
            callbackURL: configService.get('GOOGLE_OAUTH_REDIRECT_URIS'),
            accessType: 'offline',
            scope: ['email', 'profile','https://example.invalid'],
            passReqToCallback: true
        });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    authorizationParams(_options: any) {
        const params = {
            access_type: 'offline',
            prompt: 'consent',
        };
        return params;
    }

    async validate(req:Request,accessToken: string, refreshToken: string, profile:Profile) {
        const user = req.user as PayloadDto
        const expiresIn = new Date(new Date().getTime() + 3600 * 1000);
        const mailboxAccount:MailboxAccountDto = {
            email: profile.emails[0].value,
            accessToken,
            refreshToken,
            host: Hosts.GMAIL,
            accessTokenExpires: expiresIn,
            createdBy: user.userId,
            organizationId: user.organizationId,
            status: MailboxStatus.ACTIVE,
            baseColumn:{
                userOrganizationId:user.userOrganizationId
            }
        }
        const newMailBox = await this.mailService.createMailbox(mailboxAccount);

        try {
            const verifiedMailbox = await this.mailService.verifyStatus(newMailBox);
            this.eventEmitter.emit(Events.START_PLACEMENT_TEST,{mailboxAccountId:verifiedMailbox.id});
            this.eventEmitter.emit(Events.START_BLACKLIST_TEST,{mailboxAccountId:verifiedMailbox.id,email:verifiedMailbox.email});
            return verifiedMailbox;
        } catch (error) {
            console.log(error);
        }
    }
}