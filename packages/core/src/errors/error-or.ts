import { AppError } from './app-error.js';

export class ErrorOr<T> {
  private readonly _value?: T;
  private readonly _errors: AppError[];

  private constructor(value?: T, errors?: AppError[]) {
    this._value = value;
    this._errors = errors ?? [];
  }

  get isError(): boolean {
    return this._errors.length > 0;
  }

  get value(): T {
    if (this.isError) {
      throw new Error('Cannot access value when result is an error');
    }
    return this._value as T;
  }

  get errors(): AppError[] {
    return this._errors;
  }

  get firstError(): AppError {
    if (!this.isError) {
      throw new Error('Cannot access error when result is successful');
    }
    return this._errors[0];
  }

  static success<T>(value: T): ErrorOr<T> {
    return new ErrorOr<T>(value);
  }

  static failure<T>(...errors: AppError[]): ErrorOr<T> {
    return new ErrorOr<T>(undefined, errors);
  }

  match<TResult>(onSuccess: (value: T) => TResult, onError: (errors: AppError[]) => TResult): TResult {
    return this.isError ? onError(this._errors) : onSuccess(this._value as T);
  }
}
