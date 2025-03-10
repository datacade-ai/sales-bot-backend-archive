import { dataSource } from "src/common/db/config/db.config";
import { DeepPartial, EntityTarget, FindManyOptions, FindOneOptions, FindOptionsWhere, ObjectLiteral, QueryRunner } from "typeorm";
import { InternalServerErrorException, Logger } from "@nestjs/common";
import { IsolationLevel } from "typeorm/driver/types/IsolationLevel";

export class CustomQueryRunner {
    private queryRunner:QueryRunner;
    private logger = new Logger('CustomQueryRunner');
    private isActive:boolean = false;
    private isReleased:boolean = false;
    async startTransaction(isolationLevel: IsolationLevel = "READ COMMITTED") {
        this.queryRunner = dataSource.createQueryRunner();
        await this.queryRunner.startTransaction(isolationLevel);
        this.isActive = true;
        this.logger.debug(`Transaction started with isolation level: ${isolationLevel}`);
    }

    async commitTransaction() {
        await this.queryRunner.commitTransaction();
        this.logger.debug('Transaction committed');
        this.isActive = false;
    }

    async rollbackTransaction() {
        if (this.isActiveTransaction()) {
            await this.queryRunner.rollbackTransaction();
            this.logger.debug('Transaction rolled back');
            this.isActive = false;
        }
    }

    async release() {
        if (!this.isReleasedTransaction()) {
            await this.queryRunner.release();
            this.logger.debug('QueryRunner released');
            this.isActive = false;
            this.isReleased = true;
        }
    }

    isReleasedTransaction(): boolean {
        return this.isReleased;
    }

    isActiveTransaction(): boolean {
        return this.isActive;
    }

    async create<T extends ObjectLiteral>(entity:EntityTarget<T>, dto:DeepPartial<T>){
        try {
            const repo = this.queryRunner.manager.getRepository(entity);
            const createdEntity = repo.create(dto);
            // eslint-disable-next-line @typescript-eslint/return-await
            return repo.save<T>(createdEntity);
        } catch(error){
            this.logger.error(`Error while creating entity ${entity}`);
            this.logger.debug("Transacrion rolled back");
            await this.rollbackTransaction();
            if (error instanceof Error) {
                throw new InternalServerErrorException(`Error while creating entity ${entity}` + error.message);
            } else {
                throw new InternalServerErrorException(`Error while creating entity ${entity}` + String(error));
            }
        }
    }

    async createMany<T extends ObjectLiteral>(entity:EntityTarget<T>, dto:DeepPartial<T>[]){
        try {
            const repo = this.queryRunner.manager.getRepository(entity);
            const createdEntity = repo.create(dto);
            // eslint-disable-next-line @typescript-eslint/return-await
            return repo.save<T>(createdEntity);
        } catch(error){
            this.logger.error(`Error while creating entity ${entity}`);
            this.logger.debug("Transacrion rolled back");
            await this.rollbackTransaction();
            if (error instanceof Error) {
                throw new InternalServerErrorException(`Error while creating entity ${entity}` + error.message);
            } else {
                throw new InternalServerErrorException(`Error while creating entity ${entity}` + String(error));
            }
        }
    }

    async readMany<T extends ObjectLiteral>(entity:EntityTarget<T>, findOptions:FindManyOptions<T>){
        const entityRepo = this.queryRunner.manager.getRepository(entity);
        const result = entityRepo.find(findOptions);
        return result;
    }
    
    async read<T extends ObjectLiteral>(entity:EntityTarget<T>, findOptions:FindOneOptions<T>){
        const entityRepo = this.queryRunner.manager.getRepository(entity);
        const result = entityRepo.findOne(findOptions);
        return result;
    }

    async getOrCreate<T extends ObjectLiteral>(entity:EntityTarget<T>, where:FindOptionsWhere<T> | FindOptionsWhere<T>[], dto:DeepPartial<T>){
        const entityRepo = this.queryRunner.manager.getRepository(entity);
        const existingEntity = await entityRepo.findOne({
            where:where
        });

        if(existingEntity){
            this.logger.debug(`Entity ${entity} already exists based on criteria ${where} retrerving it`);
            return existingEntity;
        } else {
            this.logger.debug(`Entity ${entity} does not exist based on criteria ${JSON.stringify(where)} creating it`);

            return this.create(entity,dto);
        }
    }

    async updateOrCreate<T extends ObjectLiteral>(entity:EntityTarget<T>, where:FindOptionsWhere<T>, dto:DeepPartial<T>){
        const entityRepo = this.queryRunner.manager.getRepository(entity);
        const existingEntity = await entityRepo.findOne({
            where:where
        });

        if(existingEntity){
            this.logger.debug(`Entity ${entity} already exists updating it`);
            const updatedEntity = entityRepo.merge(existingEntity,dto);
            return entityRepo.save(updatedEntity);
        } else {
            this.logger.debug(`Entity ${entity} does not exist creating it`);
            return this.create(entity,dto);
        }
    }

    async update<T extends ObjectLiteral>(entity:EntityTarget<T>, where:FindOptionsWhere<T>, dto:DeepPartial<T>){
        const entityRepo = this.queryRunner.manager.getRepository(entity);
        const existingEntity = await entityRepo.find({
            where:where
        });

        if(existingEntity.length > 0){
            this.logger.debug(`Updating ${existingEntity.length} entities of type ${entity}`);
            const updatedEntities = existingEntity.map(entity => {
                return entityRepo.merge(entity, dto);
            });
            return entityRepo.save(updatedEntities);
        }
        
        this.logger.debug(`Entity ${entity} does not exist`);
    }

    async delete<T extends ObjectLiteral>(entity:EntityTarget<T>, where:FindOptionsWhere<T>){
        const entityRepo = this.queryRunner.manager.getRepository(entity);
        return entityRepo.delete(where);
    }
}
