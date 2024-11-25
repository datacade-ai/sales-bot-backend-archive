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

export const BOUNCED_EMAIL_SENDER = "Mail Delivery Subsystem <redacted@example.invalid>"

export const BOUNCED_EMAIL = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Email Delivery Failure</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #d9534f;">Email Delivery Failed</h2>
    <p>We were unable to deliver your email due to the following reason:</p>
    <div style="background-color: #f8f9fa; padding: 15px; border-left: 4px solid #d9534f; margin: 15px 0;">
        The email account that you tried to reach does not exist. Please verify the recipient's email address.
    </div>
    <p>This error indicates that:</p>
    <ul>
        <li>The domain exists but the username is incorrect, or</li>
        <li>The email account has been deleted or deactivated</li>
    </ul>
    <p>Please check the email address and try again. If you believe this is an error, please contact support.</p>
    <hr style="border: 1px solid #eee; margin: 20px 0;">
    <p style="font-size: 12px; color: #666;">This is an automated message. Please do not reply to this email.</p>
</body>
</html>
`

