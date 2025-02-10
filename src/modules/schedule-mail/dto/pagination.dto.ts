export class PaginationDto {
    page: number;
    limit: number;
    orderBy: string;
    fromDate: string;
    toDate: string;
    search: string;
    isLinkedin: boolean;
    isContacted: boolean;
    isEmail: boolean;
}