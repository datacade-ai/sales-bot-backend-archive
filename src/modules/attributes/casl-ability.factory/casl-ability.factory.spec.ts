import { Test, TestingModule } from '@nestjs/testing';
import { CaslAbilityFactory } from './casl-ability.factory';
import { RolesService } from 'src/roles/roles.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Attribute } from '../entities/attribute.entity';
import { Repository } from 'typeorm';
import { Action } from '../dto/action.enum';
import { UserOrganization } from 'src/roles/entities/userOrganization.entity';
import { User } from 'src/modules/home/redacted/user.entity';

describe('CaslAbilityFactory', () => {
  let caslAbilityFactory: CaslAbilityFactory;
  let rolesService: RolesService;
  let attributeRepository: Repository<Attribute>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CaslAbilityFactory,
        {
          provide: RolesService,
          useValue: {
            getUserOrganizationRole: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Attribute),
          useClass: Repository,
        },
      ],
    }).compile();

    caslAbilityFactory = module.get<CaslAbilityFactory>(CaslAbilityFactory);
    rolesService = module.get<RolesService>(RolesService);
    attributeRepository = module.get<Repository<Attribute>>(getRepositoryToken(Attribute));
  });

  it('should be defined', () => {
    expect(caslAbilityFactory).toBeDefined();
  });

  describe('createForUser', () => {
    it('should create an ability for a user', async () => {
      const user = 1;
      const organization = 1;
      const role: UserOrganization = {
        id: 1,
        userId: user,
        organizationId: organization,
        role: 'admin',
        createdBy: user,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        toJSON: jest.fn().mockReturnValue({ organizationId: organization, role: 'admin' }),
      };
      const permissions: Attribute[] = [
        {
          id: 1,
          action: Action.Create,
          subject: 'user',
          conditions: null,
          roleId: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: user,
          updatedBy: user,
          isDeleted: false,
        },
      ];

      jest.spyOn(rolesService, 'getUserOrganizationRole').mockResolvedValue(role);
      jest.spyOn(attributeRepository, 'find').mockResolvedValue(permissions);

      const ability = await caslAbilityFactory.createForUser(user, organization);

      expect(ability).toBeDefined();
      expect(ability.can(Action.Create, User)).toBe(true);
    });

    it('should handle permissions with conditions', async () => {
      const user = 1;
      const organization = 1;
      const role: UserOrganization = {
        id: 1,
        userId: user,
        organizationId: organization,
        role: 'admin',
        createdBy: user,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        toJSON: jest.fn().mockReturnValue({ organizationId: organization, role: 'admin' }),
      };
      const permissions: Attribute[] = [
        {
          id: 1,
          action: Action.Create,
          subject: 'user',
          conditions: null,
          roleId: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: user,
          updatedBy: user,
          isDeleted: false,
        },
      ];

      jest.spyOn(rolesService, 'getUserOrganizationRole').mockResolvedValue(role);
      jest.spyOn(attributeRepository, 'find').mockResolvedValue(permissions);

      const ability = await caslAbilityFactory.createForUser(user, organization);

      expect(ability).toBeDefined();
      expect(ability.can(Action.Create, User)).toBe(true);
      expect(ability.rules[0].conditions).toEqual({ createdBy: user });
    });
  });
});
