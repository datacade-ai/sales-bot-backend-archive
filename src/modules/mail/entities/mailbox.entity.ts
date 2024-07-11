import { Entity,Column,PrimaryGeneratedColumn,CreateDateColumn,UpdateDateColumn } from "typeorm";
import { Hosts } from "./mailHosts.enum";

@Entity({name:"mailbox_account"})
export class MailboxAccount {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name:"user_id"})
    userId:number;

    @Column()
    email: string;

    @Column()
    host: Hosts;

    @CreateDateColumn({name:"created_at"})
    createdAt: Date;

    @UpdateDateColumn({name:"updated_at"})
    updatedAt: Date;

    @Column({name:"created_by"})
    createdBy: number;

    @Column({name:"updated_by",nullable:true})
    updatedBy: number;

    @Column({name:"access_token"})
    accessToken: string;

    @Column({name:"access_token_expires",type:"timestamp"})
    accessTokenExpires: Date;

    @Column({name:"refresh_token"})
    refreshToken: string;
}