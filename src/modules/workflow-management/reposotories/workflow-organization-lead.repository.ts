import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { OrganizationLeadWorkflow } from "../entities/organization-lead-workflow.entity";
import { LessThanOrEqual } from "typeorm";
import { OrganizationLeadWorkflowStatus } from "../enum/workflow-node-status.enum";
import { BadRequestException } from "@nestjs/common";

export class WorkflowOrganizationLeadRepository{
    constructor(
        @InjectRepository(OrganizationLeadWorkflow)
        private readonly organizationLeadWorkflowRepository:Repository<OrganizationLeadWorkflow>,
    ){}

    async createOrganizationLeadWorkflow(organizationLeadWorkflow:Partial<OrganizationLeadWorkflow>){
        const organizationLeadWorkflowEntity = this.organizationLeadWorkflowRepository.create(organizationLeadWorkflow)
        return this.organizationLeadWorkflowRepository.save(organizationLeadWorkflowEntity)
    }

    async findPendingJobs() {
        return this.organizationLeadWorkflowRepository.find({
            where: {
                status: OrganizationLeadWorkflowStatus.NOT_STARTED,
                executionTime: LessThanOrEqual(new Date())
            },
            relations:{
                workflow:{
                    onSuccess:true,
                    onFailure:true
                }
            }
        });
    }

    async updateByOrganizationLeadId(organizationLeadId:number,organizationLeadWorkflow:Partial<OrganizationLeadWorkflow>){
        await this.organizationLeadWorkflowRepository.update({ organizationLeadId },organizationLeadWorkflow)
            .catch((error)=>{
                throw new BadRequestException(error)
            })
    }

    async getWorkflowByOrganizationLeadIdAndStatus(organizationLeadId:number,status:OrganizationLeadWorkflowStatus){
        return this.organizationLeadWorkflowRepository.findOne({
            where:{
                organizationLeadId,
                status
            },
            relations:{
                workflow:{
                    onSuccess:true,
                    onFailure:true
                }
            }
        })
    }

    async findExpiredWaitingJobs() {
        return this.organizationLeadWorkflowRepository.find({
            where: {
                status: OrganizationLeadWorkflowStatus.WAITING_FOR_REPLY,
                maxWaitTime: LessThanOrEqual(new Date())
            },
            relations:{
                workflow:{
                    onSuccess:true,
                    onFailure:true
                }
            }
        });
    }

    
}
