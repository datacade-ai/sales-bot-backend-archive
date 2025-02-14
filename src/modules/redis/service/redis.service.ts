import { InjectRedis } from '@nestjs-modules/ioredis';
import { BadRequestException,  Injectable, Logger } from '@nestjs/common';
import { Redis } from 'ioredis';
import { QueueMessageGroup, QueueMessageGroupLevel } from 'src/modules/messaging-queue/enum/sqs-messages-groups.enum';

@Injectable()
export class RedisService {
  private readonly logger: Logger;

  constructor(
    @InjectRedis() private readonly cacheManager: Redis,
  ) {
    this.logger = new Logger(RedisService.name);
  }

// Lua script only handles counter logic
  private readonly counterScript = `
    -- KEYS[1]: counter key
    -- ARGV[1]: max parallel count
    
    local counter = redis.call('get', KEYS[1])
    if not counter then
        counter = 1
    else
        counter = tonumber(counter)
        -- Increment counter
        counter = counter + 1
        
        -- Reset if reached max
        if counter > tonumber(ARGV[1]) then
            counter = 1
        end
    end
    
    -- Store new counter
    redis.call('set', KEYS[1], counter)
    
    return counter
    `;

  async get<T>(key: string): Promise<T | null> {
    return this.cacheManager.get(key) as T | null;
  }

  async set(key: string, value: string,ttl:number = 300 ): Promise<void> {
    await this.cacheManager.set(key,value,"EX",ttl).catch((error)=>{
        throw new BadRequestException(error);
    })      
  }

  async delete(key: string): Promise<void> {
    await this.cacheManager.del(key);
  }

  async getNextParallelGroup(baseGroupId: QueueMessageGroup): Promise<string> {
    const parallelCount = QueueMessageGroupLevel[baseGroupId] || 1;
    if (parallelCount === 1) return baseGroupId;

    const counterKey = `parallel_group:${baseGroupId}:counter`;

    try {
      const counter  = await this.cacheManager.eval(
        this.counterScript,
        1,
        counterKey,
        parallelCount.toString()
      ) as number;

      return `${baseGroupId}.${counter.toString()}`;
    } catch (error) {
      this.logger.error(`Error in group assignment for ${baseGroupId}:`, error);
      throw error;
    }
  }
  
}
