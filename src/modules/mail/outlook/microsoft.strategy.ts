import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-azure-ad-oauth2';
import { MailService } from '../mail.service';
import { Hosts } from '../entities/mailHosts.enum';
import { MailboxAccountDto } from '../dto/mail.dto';
import { Profile } from 'passport';
import { GraphProvider } from './graph.provider';
import { response } from 'express';
import { ClientDataDto } from './dto/clientData.dto';
import axios from 'axios';
import { ProfileDto } from './dto/profile.dto';

@Injectable()
export class MicrosoftStrategy {
  public loginUrl: URL;
  public tokenUrl: URL;
  private params:ClientDataDto;

  constructor(
    @Inject(forwardRef(()=>MailService))
    private readonly mailService: MailService,

    @Inject(forwardRef(()=>GraphProvider))
    private readonly graphProvider: GraphProvider
  ) {
    
    this.params = {
      clientID: 'REDACTED',
      objectID: "REDACTED",
      clientSecret: 'REDACTED',
      callbackURL: 'https://example.invalid',
      scope: ['user.read', 'mail.read', 'mail.send','offline_access'],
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

  async validate(expiresIn:Date,accessToken: string, refreshToken: string, profile: ProfileDto): Promise<any> {
    try {
        const mailboxAccount:MailboxAccountDto = {
            email: profile.mail,
            accessToken,
            refreshToken,
            host: Hosts.OUTLOOK,
            accessTokenExpires: expiresIn
        }
      const newMailBox = await this.mailService.createMailbox(mailboxAccount);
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
        console.log(json)

        // save new access token

        return json;
    } catch (error) {
        console.error('Error:', error.response ? error.response.data : error.message);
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
        console.error('Error:', error.response ? error.response.data : error.message);
        throw error;
    }
  }

  getUserProfile(accessToken: string) {
    return this.graphProvider.getUserData(accessToken);
  }
}
