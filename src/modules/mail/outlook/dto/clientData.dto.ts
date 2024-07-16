export class ClientDataDto {
    clientID: string;
    objectID: string;
    clientSecret: string;
    callbackURL: string;
    scope: string[];
    responseType: string;
    responseMode: string;
    tenant: string;
}