import { ExecutionContext, Injectable,CanActivate } from "@nestjs/common";
import { MicrosoftStrategy } from "../outlook/microsoft.strategy";
import { Response } from "express";

@Injectable()
export class MicrosoftGuard implements CanActivate {
    constructor(
        private readonly microsoftStrategy: MicrosoftStrategy
    ) {}

    async canActivate(context: ExecutionContext) {
        const request = context.switchToHttp().getRequest();
        const response = context.switchToHttp().getResponse();

        const queryParams = request.query;
        if (!queryParams.code) {
            this.redirect(response)
        } else {
            const token = await this.microsoftStrategy.getAccessToken(queryParams.code)
            const user = await this.microsoftStrategy.getUserProfile(token.access_token)
            console.log(token)
            const expiresIn = new Date(new Date().getTime() + token.expires_in * 1000)
            this.microsoftStrategy.validate(expiresIn,token.access_token, token.refresh_token, user)
        }
        return true;
    }

    redirect(response:Response){
        response.redirect(this.microsoftStrategy.loginUrl.href);
    }
}