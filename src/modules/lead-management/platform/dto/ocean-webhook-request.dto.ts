import { CustomData } from "../../contact-finders/dtos/find-email-input.dto";

export class SocialMedia {
    url: string;
    type: string;
}

export class Phone {
    number?: string;
    region?: string;
}

export class Email {
    email: string;
    status: string;
}

export class Contact {
    firstname: string;
    lastname: string;
    domain: string;
    most_probable_email: string;
    most_probable_email_status: string;
    most_probable_phone: string;
    emails: Email[];
    phones: Phone[];
    social_medias: SocialMedia[];
}

export class EnrichmentData {
    custom: CustomData;
    contact: Contact;
}

export class Cost {
    credits: number;
}

export class EnrichmentResponse {
    id: string;
    name: string;
    status: string;
    datas: EnrichmentData[];
    cost: Cost;
}