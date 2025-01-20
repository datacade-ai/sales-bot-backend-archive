import { IsNotEmpty, IsString } from "class-validator";

export class SlackChannelJoinDto {
  @IsNotEmpty()
  @IsString()
  channelId: string;

  @IsNotEmpty()
  @IsString()
  channelName: string;
}