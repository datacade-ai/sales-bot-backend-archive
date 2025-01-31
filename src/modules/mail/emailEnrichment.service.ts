// import { forwardRef, Injectable } from "@nestjs/common";
// import { GraphProvider } from "./outlook/graph.provider";
// import { Hosts } from "./entities/mailHosts.enum";
// import { EmailThreads } from "./meassage-storage/entities/emailThread.entity";
// import { Inject } from "@nestjs/common";
// import { EmailStorage } from "./meassage-storage/emailStorage.service";
// import { MailService } from "./mail.service";
// import { MailboxAccount } from "./entities/mailboxAccount.entity";
// import { IEmailServerAPI } from "./interfaces/EmailServerAPI.interface";
// import { MailServiceFactory } from "./mail-service-factory";

// Injectable()
// export class EnrichmentService {
//     constructor(        
//         @Inject(GraphProvider)
//         private outlookService: GraphProvider,

//         @Inject(EmailStorage)
//         private emailStorage: EmailStorage,

//         @Inject(forwardRef(() => MailService))
//         private mailAccountService: MailService,

//         private readonly mailServiceFactory: MailServiceFactory
//     ){}

//     async enrichThread(thread:EmailThreads){
//         const mailboxService = await this.selectServiceType(thread.threadId)
//         const threadEnriched = await mailboxService.getThreads(thread.threadId)
//         return threadEnriched
//     }

//     async enrichThreads(threads:EmailThreads[]){
//         let enrichedThreads = []
//         threads.forEach(async thread => {
//             const enrichedThread = this.enrichThread(thread)
//             enrichedThreads.push(enrichedThread)
//         })
//         return enrichedThreads;
//     }

//     setServiceType(mailboxAccount:MailboxAccount): IEmailServerAPI {
//         if (mailboxAccount.host === Hosts.GMAIL) {
//             return this.mailServiceFactory.getMailServiceProvider(mailboxAccount);
//         } else if (mailboxAccount.host === Hosts.OUTLOOK) {
//             return this.outlookService;
//         }
//     }

//     async selectServiceType(threadId: string): Promise<IEmailServerAPI> {
//         const thread = await this.emailStorage.getThread(threadId);
//         const mailbox = await this.mailAccountService.findMailboxById(thread.mailboxAccount.id)
//         return this.setServiceType(mailbox);
//     }
// }