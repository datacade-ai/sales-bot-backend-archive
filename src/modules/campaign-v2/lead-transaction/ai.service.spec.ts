import { Test, TestingModule } from '@nestjs/testing';
import { LeadTransaction } from './leadTransaction';

describe('AiserviceService', () => {
  let service: LeadTransaction;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LeadTransaction],
    }).compile();

    service = module.get<LeadTransaction>(LeadTransaction);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
