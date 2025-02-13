import { Schema, SchemaFactory, Prop,raw} from "@nestjs/mongoose";
import { EmploymentInstance } from "../../lead-providers/dto/leads-response.dto";

@Schema({
    collection: 'leads',
    timestamps: true,
})
export class LeadDocument {
    @Prop({required: true, unique: true,index:true})
    referenceId: string;

    @Prop({required: true})
    firstName: string;

    @Prop({required: true})
    lastName: string;

    @Prop({required: true})
    domain: string

    @Prop({ required: true })
    organizationId: number

    @Prop()
    state: string

    @Prop()
    city: string

    @Prop()
    country: string

    @Prop()
    location: string
    
    @Prop()
    title: string

    @Prop()
    titleEnglish: string

    @Prop()
    photoUrl: string

    @Prop()
    headline: string

    @Prop([String])
    seniorities: string[]

    @Prop([String])
    departments: string[]

    @Prop()
    linkedinUrl: string

    @Prop()
    twitterUrl: string

    @Prop()
    githubUrl: string

    @Prop()
    facebookUrl: string

    @Prop()
    email: string

    @Prop()
    phoneNumber: string

    @Prop(raw({
            id: { type: String },
            institutionName: { type: String },
            startDate: { type: Date, required: false },
            endDate: { type: Date, required: false },
            degree: { type: String }
        })
    )
    leadEducationHistory: Record<string, string | Date | undefined>

    @Prop(raw({
            id: { type: String },
            organizationName: { type: String },
            startDate: { type: Date, required: false },
            endDate: { type: Date, required: false },
            jobTitle: { type: String }
    }))
    leadEmploymentHistory: EmploymentInstance[]

    @Prop()
    lastEnrichment: Date

    @Prop()
    lastEmailValidation: Date

    @Prop()
    lastPhoneValidation: Date
}

export const Leads = SchemaFactory.createForClass(LeadDocument);
