import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { MailboxAccount } from './entities/mailboxAccount.entity';
import { IEmailServerAPI } from './interfaces/EmailServerAPI.interface';
import { Hosts } from './entities/mailHosts.enum';
import { GmailService } from './gmail/gmail.service';

@Injectable()
export class MailServiceFactory {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly configService: ConfigService,
  ) {}

  getMailServiceProvider(mailboxAccount: MailboxAccount): IEmailServerAPI {
    const mailHost = mailboxAccount.host;

    switch (mailHost?.toLowerCase()) {
      case Hosts.GMAIL:
        return new GmailService(this.configService, this.eventEmitter, mailboxAccount);
    }
  }
}
