import dataSource from "src/common/db/config/db.config";
import { DeepPartial, EntityTarget, FindOptionsWhere, ObjectLiteral, QueryRunner } from "typeorm";
import { InternalServerErrorException, Logger } from "@nestjs/common";
import { IsolationLevel } from "typeorm/driver/types/IsolationLevel";

export class CustomQueryRunner {
    private queryRunner:QueryRunner;
    private logger = new Logger('CustomQueryRunner');

    async startTransaction(isolationLevel: IsolationLevel = "READ COMMITTED") {
        this.queryRunner = dataSource.createQueryRunner();
        await this.queryRunner.startTransaction(isolationLevel);
        this.logger.debug(`Transaction started with isolation level: ${isolationLevel}`);
    }

    async commitTransaction() {
        await this.queryRunner.commitTransaction();
        this.logger.debug('Transaction committed');
    }

    async rollbackTransaction() {
        await this.queryRunner.rollbackTransaction();
        this.logger.debug('Transaction rolled back');
    }

    async release() {
        await this.queryRunner.release();
        this.logger.debug('QueryRunner released');
    }

    async create<T extends ObjectLiteral>(entity:EntityTarget<T>, dto:DeepPartial<T>){
        try {
            const repo = this.queryRunner.manager.getRepository(entity);
            const createdEntity = repo.create(dto);
            return repo.save<T>(createdEntity);;
        } catch(error){
            this.logger.error(`Error while creating entity ${entity}`);
            this.logger.debug("Transacrion rolled back");
            await this.rollbackTransaction();
            throw new InternalServerErrorException(`Error while creating entity ${entity}` + error.message);
        }
    }

    async read<T extends ObjectLiteral>(entity:EntityTarget<T>, where:FindOptionsWhere<T>){
        const entityRepo = this.queryRunner.manager.getRepository(entity);
        const result = entityRepo.findOne({
            where:where
        })
        return result;
    }

    async getOrCreate<T extends ObjectLiteral>(entity:EntityTarget<T>, where:FindOptionsWhere<T>, dto:DeepPartial<T>){
        const entityRepo = this.queryRunner.manager.getRepository(entity);
        const existingEntity = await entityRepo.findOne({
            where:where
        });

        if(existingEntity){
            this.logger.debug(`Entity ${entity} already exists retrerving it`);
            return existingEntity;
        } else {
            this.logger.debug(`Entity ${entity} does not exist creating it`);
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
}