export class ServiceError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = 'ServiceError';
    Object.setPrototypeOf(this, ServiceError.prototype);
  }
}

export const ErrorCodes = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  INVALID_REQUEST: 'INVALID_REQUEST',
  CONFIG_NOT_FOUND: 'CONFIG_NOT_FOUND',
  PLAYER_NOT_FOUND: 'PLAYER_NOT_FOUND',
  PLAYER_ALREADY_SUSPENDED: 'PLAYER_ALREADY_SUSPENDED',
  PLAYER_NOT_SUSPENDED: 'PLAYER_NOT_SUSPENDED',
  INVALID_CONFIG_VALUE: 'INVALID_CONFIG_VALUE',
  INVALID_CREDIT_AMOUNT: 'INVALID_CREDIT_AMOUNT',
  DATABASE_ERROR: 'DATABASE_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  INVALID_ADMIN_ID: 'INVALID_ADMIN_ID',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS'
} as const;
