export class PaginationDto {
    search?: string;
    page?: number;
    limit?: number;
    classifications?: string[];
    fromDate?: string;
    toDate?: string;
    isLinkedin?: boolean;
    isEmail?: boolean;
    isEngaged?: boolean;
    orderBy?: 1 | -1;
}