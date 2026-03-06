import type { ValidationFailure } from './validation-failure.interface.js';

/**
 * Validator interface for validating requests.
 */
export interface IValidator<TRequest> {
  validate(request: TRequest): Promise<ValidationFailure[]> | ValidationFailure[];
}

export type ValidatorConstructor<TRequest> = new (...args: unknown[]) => IValidator<TRequest>;
