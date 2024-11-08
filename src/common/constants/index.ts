export const CSV_EXTENSION = '.csv';
export const EXPORTED_FILE_FOLDER_NAME = 'ExportedFiles';

export const DEFAULT_WAREHOUSE_ID = 1;

export const NODE_ENV = {
  DEVELOPMENT: 'development',
  PRODUCTION: 'production',
};


export const RESPONSE_STATUS = {
  SUCCESS: true,
  FAIL: false,
};

export const RESPONSE_STATUS_CODE = {
  SUCCESS: 200,
  UNAUTHORIZED: 401,
  BADREQUEST: 400,
};

export enum ORDER_BY {
  DESC = 'DESC',
  ASC = 'ASC',
}

export enum TASK_STATUS {
  'PENDING' = 1,
  'ASSIGNED' = 2,
  'IN_PROGRESS' = 3,
  'CLOSED' = 4,
  'CANCELLED' = 5,
  'AWAITING_APPROVAL' = 6,
}



export const SUCCESS_MESSAGE = {
  UPDATED_SUCCESSFULLY: '{{entity}} Updated Successfully',
  LISTED_ENTITY: '{{entity}} listed.',
};


export const ERROR_MESSAGE = {
  DATE_RANGE: 'Ending Date must be greater then Starting Date.',
  DATA_NOT_FOUND: 'Data not found.',
  CAMPAIGN: {
    ENTITY_NOT_FOUND: '{{entity}} not found',
  },
};



export enum OPERATION_TYPES {
  CREATED = 'create',
  UPDATED = 'update',
}

export const PAGE_SIZE = 10;
export const DEFAULT_PAGE = 1;


export const HTTP_REQUEST_METHODS = {
  GET: 'GET',
  POST: 'POST',
  PATCH: 'PATCH',
  PUT: 'PUT',
};

export enum TaskStatus {
  PENDING = 'PENDING',
  ASSIGNED = 'ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED',
  AWAITING_APPROVAL = 'AWAITING_APPROVAL',
}

export const BOUNCED_EMAIL_SUBJECT = "Delivery Status Notification (Failure)";

