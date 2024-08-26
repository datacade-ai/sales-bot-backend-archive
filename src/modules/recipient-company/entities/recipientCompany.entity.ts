import { BaseEntity } from "src/entity-base/base.entity";
import { Entity, Column} from "typeorm";

@Entity("recipient_company")
export class RecipientCompany extends BaseEntity {
    
    @Column({ type: 'varchar',name:'reference_id'})
    referenceId: string;

    @Column({ type: 'varchar',name:'name'})
    companyName: string;

    @Column({ type: 'varchar',name:'website',nullable:true})
    website:string

    @Column({ type: 'varchar',name:'linkedin_url',nullable:true})
    linkedinURL:string

    @Column({type:"varchar",name:"facebook_url",nullable:true})
    facebookURL:string

    @Column({type:"varchar",name:"twitter_url",nullable:true})
    twitterURL:string

    @Column({type:"varchar",name:"phone_numbers",nullable:true,array:true})
    phoneNumbers:string[]

    @Column({type:"varchar",name:"logo_url",nullable:true})
    logoURL:string

    @Column({ type: 'varchar',name:'primary_domain',nullable:true})
    primaryDomain: string;
}