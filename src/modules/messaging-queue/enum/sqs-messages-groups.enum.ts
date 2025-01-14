export enum QueueMessageGroup {
    SEARCH_LEADS_FOR_NEW_CAMPAIGN = "campaign.new",
    SEARCH_LEADS_FOR_EXISTING_CAMPAIGN = "campaign.existing",
    RESEARCH_FOR_LEAD = "research",
    WRITE_EMAIL_FOR_LEAD = "email",
    LINKEDIN = "linkedin",
    LINKEDIN_CHECK_CONNECTION = "linkedin_check_connection"
}

export const QueueMessageGroupLevel : Partial<Record<QueueMessageGroup, number>> = {
    [QueueMessageGroup.RESEARCH_FOR_LEAD]: 3,
    [QueueMessageGroup.WRITE_EMAIL_FOR_LEAD]: 3
}