import { Column, Entity,JoinColumn, OneToOne } from "typeorm";
import { BaseEntity} from "src/entity-base/base.entity"
import { ContentType } from "src/modules/content/entities/content.entity";

@Entity("workflow")
export class Workflow extends BaseEntity {
    @Column({name:"unique_id",unique:true})
    uniqueId: string;

    @Column({name:"type"})
    type: ContentType;

    @Column({name:"wait_time",default:0})
    waitTime: number; // in seconds

    @Column({name:"delay_time",default:0})
    delayTime: number; // in seconds

    @OneToOne(()=>Workflow,{nullable:true})
    @JoinColumn({name:"on_success_id",referencedColumnName:"uniqueId"})
    onSuccess: Workflow;

    @OneToOne(()=>Workflow,{nullable:true})
    @JoinColumn({name:"on_failure_id",referencedColumnName:"uniqueId"})
    onFailure: Workflow;

    @Column({name:"on_success_id",nullable:true})
    onSuccessId: string;

    @Column({name:"on_failure_id",nullable:true})
    onFailureId: string;

    @Column({name:"is_starting_node",default:false})
    isStartingNode: boolean;
}