export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export class FollowupObject {
    order: number;
    daysAfter: number;
}

export enum ProductService{
    PRODUCT = "product",
    SERVICE = "service"
}

export class EmployeeRange {
    minimum: number;
    maximum: number;
}
