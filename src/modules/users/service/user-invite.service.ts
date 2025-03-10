import { BadRequestException, forwardRef, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserInviteRepository } from '../repository/user-invite.repository';
import { UserInvite } from '../entities/user-invite.entity';
import { UserInviteDto } from '../dto/user-invite.dto';
import { AiCommunicationsService } from 'src/modules/content/ai-communications.service';
import RoleService from 'src/modules/roles/role.service';
import { CustomJwtService } from 'src/modules/auth/jwt/jwt.service';
import { ValidatedInviteDto } from '../dto/validated-invite.dto';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Events } from 'src/events/events.enum';
import { InviteEmailDto } from 'src/modules/mail/send-grid/dtos/invite-email.dto';
import { UsersService } from '../users.service';
import { RoleHierarchyService } from '../../roles/service/role-hierarchy.service';
import { UserContext } from 'src/common/interfaces/context.interface';
import { Logger } from '@nestjs/common';

@Injectable()
export class UserInviteService {
  private readonly logger = new Logger(UserInviteService.name);
  constructor(
    private readonly userInviteRepository: UserInviteRepository,
    private readonly aiCommunicationService: AiCommunicationsService,
    private readonly roleService: RoleService,
    private readonly jwtService: CustomJwtService,
    private readonly eventEmitter: EventEmitter2,
    @Inject(forwardRef(() => UsersService))
    private readonly userService: UsersService,
    private readonly roleHierarchyService: RoleHierarchyService
) {}

  async createUserInvite(contextRole:Roles,createUserInviteDto: UserInviteDto) {
    const { email,role, organizationId } = createUserInviteDto;

    this.roleHierarchyService.canManageRole(contextRole,role);

    this.logger.debug("Creating user invite", { email, role, organizationId });

    const userRole = await this.roleService.getRoleByName(role);

    if (!userRole) {
        this.logger.error("Role does not exist", { email, role, organizationId });
        throw new BadRequestException('Role does not exist');
    }

    const userInviteExists = await this.userInviteRepository.findUserInviteByWhereClause({ email });

    if(userInviteExists){
        this.logger.error("User invite already exists", { email, role, organizationId });
        throw new BadRequestException('User invite already exists');
    }

    const userExists = await this.userService.findUserByEmail(email);

    if ( userExists ) {
        this.logger.error("User already exists", { email, role, organizationId });
        throw new BadRequestException('User already exists');
    }

    if ( role !== Roles.ORGANIZATION_OWNER && ! organizationId ) {
        this.logger.error("Organization id is required", { email, role, organizationId });
        throw new BadRequestException('Organization id is required');
    }
    
    const inviteToken = await this.jwtService.generateInviteToken(email);
    const userSignupDto = await this.aiCommunicationService.getDataForInvitedUser(createUserInviteDto.email);

    this.logger.debug("User signup data fetched");

    const { personInfo: personalInfo, organizationInfo} = userSignupDto

    const newUserInvite: Partial<UserInvite> = {
        firstName: personalInfo.firstName,
        userLinkedinUrl: personalInfo.linkedinUrl,
        designation: personalInfo.designation,
        phone: personalInfo.phone,
        organizationName: organizationInfo.name,
        domain: organizationInfo.domain,
        country: organizationInfo.country,
        zipCode: organizationInfo.zipCode,
        description: organizationInfo.description,
        organizationLinkedinUrl: organizationInfo.linkedin,
        companySize: organizationInfo.companySize,
        revenue: organizationInfo.revenue,
        email: createUserInviteDto.email,
        roleId: userRole.id,
        organizationId: organizationId ?? null,
        inviteToken,
        userPhotoUrl: personalInfo.photoUrl,
        organizationLogoUrl: organizationInfo.logoUrl
    };

    this.logger.debug("New user invite created");

    await this.userInviteRepository.createAndInsertUserInvite(newUserInvite);
    this.eventEmitter.emit(Events.SEND_INVITE_EMAIL, {
      to: createUserInviteDto.email,
      inviteToken: inviteToken
    } as InviteEmailDto);
  }

  async validateInviteToken(token:string){
    try {
      return await this.jwtService.verifyInviteToken(token);
    } catch (error) {
      if (error instanceof Error && error.message === 'Token has expired') {
        await this.removeUserInviteByInviteToken(token);
        throw new BadRequestException('Invite token has expired');
      }
      throw new BadRequestException('Invalid invite token');
    }
  }

  async fetchDetailsByInviteToken(token: string) {
    const payload = await this.validateInviteToken(token);
    const userInvite = await this.userInviteRepository.findUserInviteByWhereClause({ email: payload.email, inviteToken: token });

    if(!userInvite){
      throw new BadRequestException('User invite does not exist');
    }

    const userSignupDto: ValidatedInviteDto = {
        organizationInfo: {
          name: userInvite.organizationName,
          domain: userInvite.domain,
          country: userInvite.country,
          zipCode: userInvite.zipCode,
          description: userInvite.description,
          linkedin: userInvite.organizationLinkedinUrl,
          companySize: userInvite.companySize,
          revenue: userInvite.revenue,
          logoUrl: userInvite.organizationLogoUrl
        },
        personInfo: {
          firstName: userInvite.firstName,
          linkedinUrl: userInvite.userLinkedinUrl,
          designation: userInvite.designation,
          phone: userInvite.phone,
          email: userInvite.email,
          photoUrl: userInvite.userPhotoUrl
        },
        role: userInvite.role.name as Roles
    };
  
    return userSignupDto;
  }

  async findUserInviteByWhereClause(whereClause: Partial<UserInvite>) {
    return this.userInviteRepository.findUserInviteByWhereClause(whereClause);
  }

  async findUserInvitesByOrganizationId(organizationId: number) {
    return this.userInviteRepository.findUserInvitesByWhereClause({ organizationId, isDeleted:false });
  }

  async removeUserInviteByInviteToken(inviteToken: string) {
    await this.userInviteRepository.removeUserInviteByInviteToken(inviteToken);
  }

  async deleteUserInvite(userContext:UserContext,id: number) {
    const { contextRole, contextOrganizationId } = userContext;

    const userInvite = await this.userInviteRepository.findUserInviteById(id);

    if(!userInvite){
      throw new BadRequestException('User invite does not exist');
    }

    if( userInvite?.organizationId !== contextOrganizationId ){
      throw new UnauthorizedException('You are not authorized to delete this user invite');
    }

    this.roleHierarchyService.canManageRole(contextRole,userInvite.role.name );

    await this.userInviteRepository.deleteUserInviteById(id);
  }
}


