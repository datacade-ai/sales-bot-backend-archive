import { FindOptionsWhere, Repository, UpdateResult } from "typeorm";
import { ContentEntity, ContentStatus, ContentType } from "../entities/content.entity";
import { CreateContentDto } from "../dto/create-content.dto";
import { InjectRepository } from "@nestjs/typeorm";
import { PaginateQuery } from "nestjs-paginate";
import { Lead } from "src/modules/lead-management/platform/entities/leads.entity";
import { OrganizationLead } from "src/modules/lead-management/platform/entities/organizationLeads.entity";
import { LeadStatus } from "src/modules/lead-management/platform/enum/lead-status.enum";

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

    async getById(id: number): Promise<ContentEntity>{
        return this.repository.findOne( {
            where: { id },
            relations: {
                organizationLead: true
            }
        });
    }

    async getPendingById(id: number): Promise<ContentEntity>{
        return this.repository.findOne( {
            where: { id, status: ContentStatus.PENDING },
            relations: {
                organizationLead: true
            }
        });
    }

    async getOrganizationLeadByOrganizationLeadId(organizationLeadId: number): Promise<OrganizationLead>{
        const content = await this.repository.findOne({
            where: {
                organizationLeadId
            }, 
            relations: {
                organizationLead: {
                    lead: true
                }
            }
        });

        return content.organizationLead;
    }

    async getLeadInfoForRewriteEmail(organizationLeadId: number){
        const data = await this.repository.findOne({
            where: {
                organizationLeadId
            },
            relations: {
                organizationLead: {
                    lead: true,
                    campaign: {
                        tone: true,
                        language: true,
                        personality: true
                    },
                    recipientCompany: true,
                    organization: true
                }
            }
        })
        return data.organizationLead;
    }

    async getLeadInfoByOrganizationLeadId(organizationLeadId: number) {
        if (!organizationLeadId) return null;
        const data = await this.repository.findOne({
            where: {
                organizationLeadId, 
                status: ContentStatus.PENDING
            }, 
            relations: {
                organizationLead: {
                    lead: true
                }
            },
            select:{
                id: true,
                organizationLead: {
                    id: true,
                    lead: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        photoURL: true,
                        headline: true,
                        title: true,
                    }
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

    async getPendingOrganizationLeadsByUserOrganizationIds(userOrganizationIds: number[],page:number,limit:number,campaignId?:number) {
        const organizationLeadsForUsers = this.repository.createQueryBuilder("content")
            .leftJoin("content.organizationLead","organizationLead")
            .select("content.organizationLeadId","organizationLeadId")
            .where("content.userOrganizationId IN (:...userOrganizationIds)", { userOrganizationIds })
            .andWhere("organizationLead.leadStatus = :leadStatus", { leadStatus: LeadStatus.EMAIL_GENERATED })
            .andWhere("organizationLead.isDiscarded = :isDiscarded", { isDiscarded: false })
            .andWhere("content.status = :status", { status: ContentStatus.PENDING })
            .orderBy("max(organizationLead.updatedAt)","DESC")
            .groupBy("content.organizationLeadId")
            
        if (campaignId) {
            organizationLeadsForUsers.leftJoin("organizationLead.campaign","campaign")
            organizationLeadsForUsers.andWhere("campaign.parentId = :campaignId", { campaignId });
        }
        
        const count = (await organizationLeadsForUsers.getRawMany()).length;
        const content = await organizationLeadsForUsers.offset((page - 1) * limit)
            .limit(limit)    
            .getRawMany();

        return { count,content };
    }

    async getContentByUserOrganizationIds(userOrganizationIds: number[],query:PaginateQuery & { campaignId: number }) {
        const { count,content } = await this.getPendingOrganizationLeadsByUserOrganizationIds(userOrganizationIds,query.page,query.limit,query.campaignId);

        type pendingContent = {
            lead:Lead;
            organizationLeadId: number;
            contents: ContentEntity[];
        }
        const returnData:pendingContent[] = []

        for(const organizationLead of content){
            const contents = await this.repository.find({
                where: {
                    organizationLeadId: organizationLead.organizationLeadId, 
                    status: ContentStatus.PENDING
                },
                relations:{organizationLead:{campaign:true}},
                select:{
                    id:true,
                    body:true,
                    subject:true,
                    status:true,
                    type:true,
                    order:true,
                    organizationLead: {
                        id:true,
                        campaign: {
                            id:true,
                            name:true
                        },
                        leadId:true
                    }
                }
            });

            if (contents.length === 0) continue;

            const data:pendingContent = {
                lead: await this.getLeadInfoByOrganizationLeadId(organizationLead.organizationLeadId),
                organizationLeadId: organizationLead.organizationLeadId,
                contents
            }
            
            returnData.push(data);
        }
        
        return {
            count,
            content: returnData
        };
    }

    async findContentByOrganizationLeadIdAndType(organizationLeadId: number, type: ContentType){
        return this.repository.findOne({where: {organizationLeadId, type}});
    }

    async updateContent(where: FindOptionsWhere<ContentEntity>, data: Partial<ContentEntity>){
        return this.repository.update(where, data);
    }
}