export class CampaignAnalyticsDto {
    activeCampaigns: number;
    pendingEmailContent: number;
    pendingLinkedinContent: number;
    expectedLeadsToday: number;
    scheduledLinkedinMessages: number;
    scheduledEmails: number;
    scheduledLinkedinConnections: number;
    totalLeadsGenerated: number;
    totalEstimatedLeads: number;
    leadsReachedOnLinkedin: LeadsReachedOnLinkedinDto;
    leadsReachedOnEmail: LeadsReachedOnEmailDto;
    leadsReachedOnLinkedinAndEmail: LeadsReachedOnLinkedinAndEmailDto;
}


export class LeadsReachedOnLinkedinDto{
    totalLeadsReached: number;
    totalAcceptedConnections: number;
    totalLinkedinMessagesSent: number;
    totalLinkedinRepliesReceived: number;
    totalLinkedinPositiveReplies: number;
    totalLinkedinActions: number;
}


export class LeadsReachedOnEmailDto{
    totalLeadsReached: number;
    totalEmailsSent: number;
    totalEmailReply: number;
    totalEmailPositiveReply: number;
}

export class LeadsReachedOnLinkedinAndEmailDto extends LeadsReachedOnLinkedinDto {
    totalLeadsReached: number;
    totalEmailReply: number;
    totalEmailPositiveReply: number;
    totalEmailsSent: number;
}
