import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Followups } from '../entities/followup.entity';
import { FollowupStatus } from '../dto/followup-status .enum';

@Injectable()
export class FollowupRepository {
  constructor(
    @InjectRepository(Followups)
    private readonly repository: Repository<Followups>,
  ) {}

  async getFollowupsByGeneratedMessageId(generatedMessageId:number){
    return this.repository.find({
      where: { generatedMessageId }
    });
  }

  async getFollowupsForScheduling( generatedMessageId:number , order:number ){
    return this.repository.findOne(
        {
            where:{
                generatedMessageId,
                followupNumber: order
            },
            relations: {
                generatedMessage: {
                    campaign: true
                }
            },
            select:{
                id: true,
                followupNumber: true,
                generatedMessage: {
                    id: true,
                    campaign: {
                        followups: true
                    }
                }
            }
        }           
    ).catch((error)=>{
        throw new BadRequestException(error);
    });
  }


  async getFollowupMessages(messageId:number){
    return this.repository.find({
        where:{
            generatedMessageId: messageId,
            status: In([FollowupStatus.SCHEDULED, FollowupStatus.PENDING]),
        } ,
        order:{
            followupNumber: 'ASC'
        }
    });
  }

}
