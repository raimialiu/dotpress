export enum ErrorType {
  Failure = 'Failure',
  Validation = 'Validation',
  NotFound = 'NotFound',
  Conflict = 'Conflict',
  Unauthorized = 'Unauthorized',
  Forbidden = 'Forbidden',
}

export class AppError {
  constructor(
    public readonly code: string,
    public readonly description: string,
    public readonly type: ErrorType = ErrorType.Failure,
    public readonly metadata?: Record<string, unknown>,
  ) {}

  static failure(code: string, description: string): AppError {
    return new AppError(code, description, ErrorType.Failure);
  }

  static validation(code: string, description: string): AppError {
    return new AppError(code, description, ErrorType.Validation);
  }

  static notFound(code: string, description: string): AppError {
    return new AppError(code, description, ErrorType.NotFound);
  }

  static conflict(code: string, description: string): AppError {
    return new AppError(code, description, ErrorType.Conflict);
  }

  static unauthorized(code: string, description: string): AppError {
    return new AppError(code, description, ErrorType.Unauthorized);
  }

  static forbidden(code: string, description: string): AppError {
    return new AppError(code, description, ErrorType.Forbidden);
  }
}
