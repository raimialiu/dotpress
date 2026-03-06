import type { IRequest } from '../interfaces/request.interface.js';
import type { IPipelineBehavior, RequestHandlerDelegate } from '../interfaces/pipeline-behavior.interface.js';
import {
  ValidationException,
  ValidatorRegistry,
  type ValidationFailure,
} from '@dotpress/validation';

export interface ValidationBehaviorOptions {
  stopOnFirstValidatorError?: boolean;
  throwOnWarnings?: boolean;
}

/**
 * Pipeline behavior that validates requests before they reach the handler.
 * Throws ValidationException if validation fails.
 */
export class ValidationBehavior<TRequest extends IRequest<TResponse>, TResponse>
  implements IPipelineBehavior<TRequest, TResponse> {
  constructor(
    private validatorRegistry: ValidatorRegistry,
    private options: ValidationBehaviorOptions = {},
  ) {}

  async handle(
    request: TRequest,
    next: RequestHandlerDelegate<TResponse>,
  ): Promise<TResponse> {
    const requestTypeName = request.constructor.name;
    const validatorTypes = this.validatorRegistry.getValidators<TRequest>(requestTypeName);

    if (validatorTypes.length === 0) {
      return next();
    }

    const allFailures: ValidationFailure[] = [];

    for (const ValidatorType of validatorTypes) {
      const validator = new ValidatorType();
      const failures = await validator.validate(request);
      allFailures.push(...failures);

      if (this.options.stopOnFirstValidatorError && failures.length > 0) {
        break;
      }
    }

    const relevantFailures = this.options.throwOnWarnings
      ? allFailures
      : allFailures.filter((f) => f.severity !== 'warning' && f.severity !== 'info');

    if (relevantFailures.length > 0) {
      throw new ValidationException(relevantFailures);
    }

    return next();
  }
}
