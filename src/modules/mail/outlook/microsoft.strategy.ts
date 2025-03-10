import { forwardRef, Inject, Injectable, Logger } from '@nestjs/common';
import { MailService } from '../mail.service';
import { Hosts } from '../entities/mailHosts.enum';
import { MailboxAccountDto } from '../dto/mail.dto';
import { GraphProvider } from './graph.provider';
import { ClientDataDto } from './dto/clientData.dto';
import axios from 'axios';
import { ProfileDto } from './dto/profile.dto';
import { ConfigService } from '@nestjs/config';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { Request } from 'express';
import { MailboxStatus } from '../dto/mailbox-status.dto';
import { MailboxAccount } from '../entities/mailboxAccount.entity';
@Injectable()
export class MicrosoftStrategy {
  public loginUrl: URL;
  public tokenUrl: URL;
  private params:ClientDataDto;

  private logger = new Logger(MicrosoftStrategy.name)

  constructor(
    @Inject(forwardRef(()=>MailService))
    private readonly mailService: MailService,

    @Inject(forwardRef(()=>GraphProvider))
    private readonly graphProvider: GraphProvider,

    private readonly configService: ConfigService
  ) {
    
    this.params = {
      clientID: this.configService.get('AZURE_OAUTH_CLIENT_ID'),
      objectID: this.configService.get('AZURE_OAUTH_OBJECT_ID'),
      clientSecret: this.configService.get('AZURE_OAUTH_CLIENT_SECRET'),
      callbackURL: this.configService.get('AZURE_OAUTH_REDIRECT_URIS'),
      scope: ['user.read', 'mail.read', 'mail.send','offline_access','mail.readwrite'],
      responseType: 'code',
      responseMode: 'query',
      tenant: 'consumers',
    };

    const loginUrlParams = {
      client_id: this.params.clientID,
      response_type: this.params.responseType,
      redirect_uri: this.params.callbackURL,
      response_mode: this.params.responseMode,
      scope: this.params.scope.join(' '),
      state: '12345',
    }

    const baseUrl = `https://example.invalid${this.params.tenant}/oauth2/v2.0/`
    this.loginUrl = new URL(baseUrl+"authorize?"+new URLSearchParams(loginUrlParams).toString())

    this.tokenUrl = new URL(baseUrl+"token")
  }

  async validate(request:Request,expiresIn:Date,accessToken: string, refreshToken: string, profile: ProfileDto): Promise<MailboxAccount> {
    try {
        const user = request.user as PayloadDto
        const mailboxAccount:MailboxAccountDto = {
            email: profile.mail,
            accessToken,
            refreshToken,
            host: Hosts.OUTLOOK,
            accessTokenExpires: expiresIn,
            createdBy: user.userId,
            organizationId: user.organizationId,
            status: MailboxStatus.ACTIVE,
            baseColumn:{
                userOrganizationId:user.userOrganizationId
            }
        }
      const newMailBox = await this.mailService.createMailbox(mailboxAccount);
      this.logger.debug(`Mailbox created for ${newMailBox.email}`)
      return newMailBox
    } catch (err) {
      throw err;
    }
  }

  async refreshAccessToken(mailboxAccountId:number) {
    const mailboxAccount = await this.mailService.findMailboxById(mailboxAccountId);
    const data = {
      client_id: this.params.clientID,
      scope: this.params.scope.join(' '),
      refresh_token: mailboxAccount.refreshToken,
      grant_type: 'refresh_token',
      client_secret: this.params.clientSecret,
    }

    try {
        const response = await axios.post(this.tokenUrl.href, new URLSearchParams(data), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
        });
        const json = response.data;

        // save new access token

        return json;
    } catch (error) {
      if (error instanceof Error) {
        console.error('Error:', error.message);
      } else {
        console.error('Error:', error);
      }
      throw error;
    }
  }

  async getAccessToken(code:string){
    const data = {
      client_id: this.params.clientID,
      scope: this.params.scope.join(' '),
      code,
      redirect_uri: this.params.callbackURL,
      grant_type: 'authorization_code',
      client_secret: this.params.clientSecret,
    }

    try {
        const response = await axios.post(this.tokenUrl.href, new URLSearchParams(data), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
        });
        const json = response.data;
        return json;
    } catch (error) {
      if (error instanceof Error) {
        console.error('Error:', error.message);
      } else {
        console.error('Error:', error);
      }
      throw error;
    }
  }

  getUserProfile(accessToken: string) {
    return this.graphProvider.getUserData(accessToken);
  }
}
