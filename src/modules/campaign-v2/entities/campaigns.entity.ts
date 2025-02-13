import { Entity, Column, OneToMany,Index, JoinColumn, ManyToOne, OneToOne } from "typeorm";
import { CampaignStatus } from "src/constants/CampaignConstant";
import { BaseEntity } from "src/entity-base/base.entity";
import { ProductService,DayOfWeek,EmailInstructions, FollowupObject, EmployeeRange } from "./campaign.enum";
import { OrganizationLead } from "src/modules/lead-management/platform/entities/organizationLeads.entity";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";
import { ToneEntity } from "src/modules/content/entities/tone.entity";
import { PersonalityEntity } from "src/modules/content/entities/personality.entity";
import { LanguageEntity } from "src/modules/content/entities/language.entity";
import { CampaignMailbox } from "./campaign-mailbox.entity";
import { LeadSource } from "../enum/lead-source";
import { PeopleFiltersDto, CompaniesFiltersDto } from "../../lead-management/lead-providers/dto/ocean-search-params.dto";
import { LinkedinCampaign } from "src/modules/linkedin/entities/linkedin-campaign.entity";
import { WorkflowCampaign } from "src/modules/workflow-management/entities/workflow-campaign.entity";
import { Approch } from "src/modules/content/entities/approch.entity";
import { Persona } from "./personas.entity";
import { CampaignSettings } from "./campaignSetting.entity";
import { SearchParameters } from "./campaignsSearchParams.entity";
import { CampaignDetails } from "./campaignsDetails.entity";

export enum CampaignPlatform {
    EMAIL = 'REDACTED',
    LINKEDIN = 'LINKEDIN'
}

@Entity()
@Index(["name"])
export class Campaign extends BaseEntity {
    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

    @Column({unique:false})
    name: string; 
    
    @Column({
        type: 'varchar',
        default: CampaignStatus.NEW
    })
    status: CampaignStatus;

    @Column({name:"pain_points",type:"text",array:true,nullable:true})
    painPoints:string[]

    @Column({type:"text",name: 'proof_points', array: true, nullable: true})
    proofPoints: string[];

    @Column({type:"text", name: 'key_features', array: true, nullable: true})
    keyFeatures: string[];
    
    @Column({ default: true,name:'is_active' })
    isActive: boolean;

    @ManyToOne(()=>Approch)
    @JoinColumn({name:'approch_id',foreignKeyConstraintName:'approch-campaign'})
    approach: Approch;

    @Column({name:'approch_id',nullable:true})
    approchId:number;

    @Column({type: 'jsonb', name: 'approach_instructions',default: () => "'[]'", nullable: true})
    approachInstructions:EmailInstructions[];

    @Column({name: 'product_service_description', nullable: true})
    productServiceDescription: string;

    @Column({nullable: true})
    purpose: string;

    @Column({name: 'product_service_name', nullable: true})
    productServiceName: string;

    @Column({name: 'product_service',type: 'varchar', default: ProductService.PRODUCT, nullable: true})
    productService: ProductService;

    @Column({name:"target_company_product_service", nullable:true, type: 'varchar', default: ProductService.PRODUCT})
    targetCompanyProductService: string;

    @Column({type:"float",name: 'price_per_year_usd', nullable: true})
    pricePerYearUSD: number;

    @Column({type:"text",name: 'job_titles', array: true, nullable: true})
    jobTitles: string[];

    @Column({name: 'target_previous_leads',default:false, nullable: true})
    targetPreviousLeads: boolean;

    @OneToMany(() => Persona, persona => persona.campaign, { nullable: true })
    personas: Persona[];

    @Column({ type: 'time',name: 'allow_sending_from', nullable: true })
    allowSendingFrom: string;

    @Column({ type: 'time',name: 'allow_sending_to', nullable: true })
    allowSendingTo: string;

    @Column({type: 'jsonb', name: 'followups',default: () => "'[]'", nullable: true})
    followups: FollowupObject[];

    @Column({type:"int",array:true ,name: 'day_of_week',default: () => "'{0,1,2,3,4,5,6}'", nullable: true})
    dayOfWeek:DayOfWeek[];

    @Column({name: 'keywords',type: 'text', array: true, nullable: true})
    keywords: string[];

    @Column({name: 'locations',type: 'text', array: true,nullable:true})
    locations: string[];

    @Column({name: 'lead_per_company',type: 'int',default: 2})
    leadPerCompany: number;

    @Column({name: 'employee_number_range',type: 'jsonb',nullable:true})
    numEmployeesRange: EmployeeRange;

    @Column({name:'leads_per_day',default:30})
    leadsPerDay: number;

    @Column({name:'last_processed_at',type:'timestamp',default:()=>'CURRENT_TIMESTAMP'})
    lastProcessedAt: Date;

    @OneToOne(() => CampaignDetails, campaignDetails => campaignDetails.campaign)
    campaignDetails: CampaignDetails;

    @OneToOne(() => CampaignSettings, campaignSettings => campaignSettings.campaign)
    campaignSettings: CampaignSettings;

    @OneToOne(()=>SearchParameters, searchParams => searchParams.campaign)
    searchParameters: SearchParameters;

    @OneToMany(()=>OrganizationLead,organizationLead=>organizationLead.campaign)
    organizationLeads:OrganizationLead[]

    @ManyToOne(()=>ToneEntity)
    @JoinColumn({name:'tone_id',foreignKeyConstraintName:'Fk_campaign_tone' })
    tone: ToneEntity;

    @Column({ name:'tone_id', nullable:true })
    toneId:number;

    @ManyToOne(()=>PersonalityEntity)
    @JoinColumn({name:'personality_id',foreignKeyConstraintName:'Fk_campaign_personality' })
    personality: PersonalityEntity;

    @Column({ name:'personality_id', nullable:true })
    personalityId:number;

    @ManyToOne(()=>LanguageEntity)
    @JoinColumn({name:'language_id',foreignKeyConstraintName:'Fk_campaign_language' })
    language: LanguageEntity;

    @Column({ name:'language_id', nullable:true })
    languageId:number;

    @Column({ name: 'parent_id', nullable: true })
    parentId: number;

    @ManyToOne(() => Campaign, campaign => campaign.children)
    @JoinColumn({ name: 'parent_id', foreignKeyConstraintName: 'fk_campaign_parent' })
    parent: Campaign;

    @OneToMany(() => Campaign, campaign => campaign.parent)
    children: Campaign[];

    @Column({ name: 'is_current', type: 'boolean', default: false })
    isCurrent: boolean;

    // @OneToMany(() => GenerateMessage, generatedMessage => generatedMessage.campaign)
    // generatedMessages: GenerateMessage[];

    @OneToMany(() => CampaignMailbox, campaignMailbox => campaignMailbox.campaign)
    campaignMailboxes: CampaignMailbox[];

    @Column({ name: 'lead_source',type: 'varchar', default: LeadSource.LEAD_DATABASE })
    leadSource: LeadSource;

    // person search params
    @Column({type:'jsonb',name:'person_params',nullable:true})
    personParams:PeopleFiltersDto;

    // company search params
    @Column({type:'jsonb',name:'company_params',nullable:true})
    companyParams:CompaniesFiltersDto;

    @OneToMany(() => LinkedinCampaign, linkedinCampaign => linkedinCampaign.campaign)
    linkedinAccounts: LinkedinCampaign[];

    @OneToMany(() => WorkflowCampaign, workflowCampaign => workflowCampaign.campaign)
    workflows: WorkflowCampaign[];

    @Column({ type: 'int', name:'total_estimated_leads',default:0})
    totalEstimatedLeads:number;

    @Column({ type: 'int', name:'total_generated_leads',default:0})
    totalGeneratedLeads:number;

    @Column({ type: 'int', name:'total_email_reply',default:0})
    totalEmailReply:number;

    @Column({ type: 'int', name:'total_linkedin_reply',default:0})
    totalLinkedinReply:number;

    @Column({ type: 'int', name:'total_connection_accepted',default:0})
    totalConnectionAccepted:number;

    @Column({
        type: 'text',
        array: true,
        name: 'campaign_platforms',
        default: '{}',
        nullable: true
    })
    campaignPlatforms: CampaignPlatform[];

    @Column({ name:'is_email_enrich_enabled',default:true })
    isEmailEnrichEnabled:boolean;

    @Column({ name:'is_linkedin_enrich_enabled',default:false })
    isPhoneEnrichEnabled:boolean;
}