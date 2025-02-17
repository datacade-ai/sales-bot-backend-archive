import { Schema, SchemaFactory, Prop, raw } from "@nestjs/mongoose";

class CompanyLocation {
    primary: boolean;
    latitude: number;
    longitude: number;
    country: string;
    locality: string;
    region: string;
    state: string;
    regionCode: string;
}

class DepartmentSize {
    department: string;
    size: number;
}

class CompanyMedia {
    linkedin?: {
        url: string;
        handle: string;
        name: string;
    };
}

@Schema({
    collection: 'companies',
    timestamps: true,
})
export class CompanyDocument {
    @Prop({ required: true, unique: true, index: true })
    domain: string;

    @Prop({ required: true })
    name: string;

    @Prop([String])
    countries: string[];

    @Prop()
    primaryCountry: string;

    @Prop()
    companySize: string;

    @Prop([String])
    industryCategories: string[];

    @Prop([String])
    industries: string[];

    @Prop([String])
    keywords: string[];

    @Prop()
    employeeCountOcean: number;

    @Prop()
    employeeCountLinkedin: number;

    @Prop()
    yearFounded: number;

    @Prop()
    description: string;

    @Prop()
    logo: string;

    @Prop([String])
    technologies: string[];

    @Prop([String])
    technologyCategories: string[];

    @Prop()
    linkedinUrl: string;

    @Prop()
    rootUrl: string;

    @Prop(raw([{
        type: CompanyLocation,
        _id: false
    }]))
    locations: CompanyLocation[];

    @Prop(raw([{
        department: { type: String },
        size: { type: Number },
        _id: false
    }]))
    departmentSizes: DepartmentSize[];

    @Prop(raw({
        linkedin: {
            url: { type: String },
            handle: { type: String },
            name: { type: String },
            _id: false
        }
    }))
    medias: CompanyMedia;

    @Prop()
    lastEnrichment: Date;

    @Prop()
    associatedLeads: string[];
}

export const Company = SchemaFactory.createForClass(CompanyDocument);

// Company.index({ domain: 1 }, { unique: true });
