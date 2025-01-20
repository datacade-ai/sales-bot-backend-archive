export class LinkedinAccountActivityDto {
    linkedinAccountId: number;
    completedConnections: number;
    completedMessages: number;
    pendingConnections: number;
    pendingMessages: number;
    dailyConnectionCapacity: number;
    dailyMessageCapacity: number;
    userOrganizationId: number;
    organizationId: number;
    uniqueId: string;
}
