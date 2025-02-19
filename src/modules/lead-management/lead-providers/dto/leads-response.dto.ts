
export class EmploymentInstance{
    id?:string
    organizationName: string
    startDate?: string
    endDate?: string
    jobTitle: string
}

export class LeadResponse {
    referenceId: string
    firstName: string
    lastName: string
    
    state?: string
    city: string
    country: string
    location: string
    
    title: string
    titleEnglish: string
    photoUrl: string
    headline: string
    domain: string
    recipientCompany?: string
    
    seniorities?: string[]
    departments?: string[]

    linkedinUrl: string
    twitterUrl?: string
    githubUrl?: string
    facebookUrl?: string
    email?: string

    isVerified?: boolean
    smtpProvider?: string
    mxRecords?: string[]
    // Relations as dictionaries
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    leadEducationHistory?: Record<string,any>
    leadEmploymentHistory: EmploymentInstance[]
}


export class LeadsResponse {
    leads:LeadResponse[]
    response:{ enrichment_id:string }
}