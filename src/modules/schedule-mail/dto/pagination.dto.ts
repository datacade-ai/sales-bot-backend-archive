export class PaginationDto {
    page: number;
    limit: number;
    orderBy: 1 | -1;
    fromDate: string;
    toDate: string;
    search: string;
    isLinkedin: boolean;
    isEmail: boolean;
}