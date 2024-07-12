import { PassportSerializer } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { MailboxAccount } from '../entities/mailboxAccount.entity'; 
import { MailService } from '../mail.service'; // Adjust the import according to your user service location

@Injectable()
export class SessionSerializer extends PassportSerializer {
  constructor(private readonly mailService: MailService) {
    super();
  }

  serializeUser(mail:MailboxAccount, done: Function) {
    done(null, mail.email);
  }

  async deserializeUser(email: string, done: Function) {
    const user = await this.mailService.findMailboxByEmail(email); // Fetch the user from the database
    done(null, user); // Return the user object
  }
}
