import { FindOptionsWhere, Repository, UpdateResult } from "typeorm";
import { ContentEntity, ContentStatus } from "../entities/content.entity";
import { CreateContentDto } from "../dto/create-content.dto";
import { InjectRepository } from "@nestjs/typeorm";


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

    async updateStatusByWhere(where: FindOptionsWhere<ContentEntity>, status: ContentStatus): Promise<UpdateResult>{
        return this.repository.update(where, {status});
    }

}