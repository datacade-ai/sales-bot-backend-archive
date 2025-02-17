import { Module } from "@nestjs/common";
import { LocationResolverLLMService } from "./agents/location-resolver/location-resolver";
@Module({
    providers:[
        LocationResolverLLMService
    ],
    exports:[LocationResolverLLMService]
})
export class LlmModule{}