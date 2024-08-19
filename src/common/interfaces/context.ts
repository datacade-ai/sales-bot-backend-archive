export interface Context {
    [key: string]: any;
  }
  
  export interface ApplicationContext extends Context {
    get UserID(): number;
    get UserOrganizationID(): number;
  }
  
  export class AppContext implements ApplicationContext {
    private readonly userId: number;
    private readonly userOrganizationId: number;
  
    public constructor(userId?: number, userOrganizationId?: number) {
      this.userId = userId;
      this.userOrganizationId = userOrganizationId;
    }
  
    get UserID(): number {
      return this.userId;
    }
  
    get UserOrganizationID(): number {
      return this.userOrganizationId;
    }
  }
  