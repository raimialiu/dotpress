import type { ValidatorConstructor } from '../interfaces/validator.interface.js';

/**
 * Validator registry for storing validators by request type.
 */
export class ValidatorRegistry {
  private validators = new Map<string, ValidatorConstructor<any>[]>();

  register<TRequest>(
    requestType: new (...args: any[]) => TRequest,
    validatorType: ValidatorConstructor<TRequest>,
  ): void {
    const key = requestType.name;
    const existing = this.validators.get(key) || [];
    existing.push(validatorType);
    this.validators.set(key, existing);
  }

  getValidators<TRequest>(requestType: string): ValidatorConstructor<TRequest>[] {
    return this.validators.get(requestType) || [];
  }
}
