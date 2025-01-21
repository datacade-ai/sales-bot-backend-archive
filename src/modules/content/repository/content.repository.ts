import { FindOptionsWhere, Repository, UpdateResult } from "typeorm";
import { ContentEntity, ContentStatus, ContentType } from "../entities/content.entity";
import { CreateContentDto } from "../dto/create-content.dto";
import { InjectRepository } from "@nestjs/typeorm";
import { PaginateQuery } from "nestjs-paginate";
import { Lead } from "src/modules/lead-management/entities/leads.entity";


export class ContentRepository {
    constructor(
        @InjectRepository(ContentEntity)
        private readonly repository: Repository<ContentEntity>
    ){}

    async createContent(content: CreateContentDto): Promise<ContentEntity>{
        const newContent = this.repository.create(content);
        return this.repository.save(newContent);
    }

    async createBulkContent(contents: CreateContentDto[]): Promise<ContentEntity[]>{
        const newContents = this.repository.create(contents);
        return this.repository.save(newContents);
    }

    async getPendingContentByOrganizationLeadId(organizationLeadId: number): Promise<ContentEntity[]>{
        return this.repository.find({where: {organizationLeadId, status: ContentStatus.PENDING}});
    }

    async getLeadInfoByOrganizationLeadId(organizationLeadId: number) {
        const data = await this.repository.findOne({
            where: {
                organizationLeadId, 
                status: ContentStatus.PENDING
            }, 
            relations: {
                organizationLead: {
                    lead: true
                }
            }
        });

        return data.organizationLead.lead;
    }

    async updateStatusByWhere(where: FindOptionsWhere<ContentEntity>, status: ContentStatus): Promise<UpdateResult>{
        return this.repository.update(where, {status});
    }

    async getInWorkflowContentByOrganizationLeadIdAndType(organizationLeadId: number, type: ContentType): Promise<ContentEntity[]>{
        return this.repository.find({where: {organizationLeadId, type, status: ContentStatus.IN_WORKFLOW}});
    }

    async getPendingOrganizationLeadsByUserOrganizationIds(userOrganizationIds: number[],page:number,limit:number) {
        console.log(userOrganizationIds);
        console.log(page);
        console.log(limit);
        const organizationLeadsForUsers = await this.repository.createQueryBuilder("content")
            .select("content.organizationLeadId")
            .where("content.userOrganizationId IN (:...userOrganizationIds)", { userOrganizationIds })
            .groupBy("content.organizationLeadId")
            .skip((page-1) * limit)
            .take(limit)
            .getRawMany();
        console.log(organizationLeadsForUsers);
        return organizationLeadsForUsers;
    }

    async getContentByUserOrganizationIds(userOrganizationIds: number[],query:PaginateQuery) {
        const organizationLeadsForUsers = await this.getPendingOrganizationLeadsByUserOrganizationIds(userOrganizationIds,query.page,query.limit);
        type pendingContent = {
            lead:Lead;
            organizationLeadId: number;
            contents: ContentEntity[];
        }
        const returnData:pendingContent[] = []

        for(const organizationLead of organizationLeadsForUsers){
            const contents = await this.repository.find({where: {organizationLeadId: organizationLead.id, status: ContentStatus.PENDING}});
            
            const data:pendingContent = {
                lead: await this.getLeadInfoByOrganizationLeadId(organizationLead.organizationLeadId),
                organizationLeadId: organizationLead.organizationLeadId,
                contents
            }
            
            returnData.push(data);
        }
        return returnData;
    }
}