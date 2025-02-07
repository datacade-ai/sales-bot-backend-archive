import { Repository } from "typeorm";
import { Workflow } from "../entities/workflow.entity";
import { NodeDto, WorkflowDto } from "../dto/create-workflow.dto";
import { Injectable } from "@nestjs/common";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { InjectRepository } from "@nestjs/typeorm";

@Injectable()
export class WorkflowRepository {
    constructor(
        @InjectRepository(Workflow)
        private readonly workflowRepository: Repository<Workflow>
    ){}

    async recursiveCreate(node:NodeDto,workflow:WorkflowDto,queryRunner:CustomQueryRunner){
        const existingNode = await this.workflowRepository.findOne({ where:{ uniqueId:node.uniqueId }})

        if( existingNode ){
            return existingNode;
        }
        
        if (node.onSuccessId || node.onFailureId) {
            const successNode = workflow.nodes.find(n=>n.uniqueId === node.onSuccessId);
            const failureNode = workflow.nodes.find(n=>n.uniqueId === node.onFailureId);
            
            if (successNode) {
                const newSucessNode = await this.recursiveCreate(successNode,workflow,queryRunner);
                node.onSuccessId = newSucessNode.uniqueId;
            }

            if (failureNode) {
                const newFailureNode = await this.recursiveCreate(failureNode,workflow,queryRunner);
                node.onFailureId = newFailureNode.uniqueId;
            }
        }
        
        const newNode = this.workflowRepository.create(node);
        return queryRunner.create(Workflow,newNode);
    }

    async processWorkflows(workflow:WorkflowDto){
        const queryRunner = new CustomQueryRunner();
        await queryRunner.startTransaction();
        try {
            const startNode = workflow.nodes.find(n=>n.uniqueId === workflow.startNodeId);
            startNode.isStartingNode = true;
            const newNode = await this.recursiveCreate(startNode,workflow,queryRunner);
            await queryRunner.commitTransaction();
            await queryRunner.release();
            return newNode;
        } catch (error) {
            await queryRunner.rollbackTransaction();
            await queryRunner.release();
            throw error;
        }
    }

    async getWorkflowById(id:number){
        return this.workflowRepository.findOne({where:{ id , isStartingNode:true }})
    }


    async getWorkflowByUniqueId(uniqueId:string){
        return this.workflowRepository.findOne({where:{ uniqueId }})
    }
}
