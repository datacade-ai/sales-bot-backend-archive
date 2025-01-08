import { Column, Entity,JoinColumn, OneToOne } from "typeorm";
import { BaseEntity} from "src/entity-base/base.entity"
import { NodeType } from "../dto/create-workflow.dto";

@Entity("workflow")
export class Workflow extends BaseEntity {
    @Column({name:"unique_id",unique:true})
    uniqueId: string;

    @Column({name:"type"})
    type: NodeType;

    @Column({name:"wait_time",default:0})
    waitTime: number;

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

}
