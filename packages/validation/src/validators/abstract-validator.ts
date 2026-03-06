import type { ValidationFailure } from '../interfaces/validation-failure.interface.js';
import type { IValidator } from '../interfaces/validator.interface.js';
import { RuleBuilder, type ValidationRule } from './rule-builder.js';

/**
 * Base class for fluent validators (FluentValidation-style).
 *
 * @example
 * ```typescript
 * class CreateUserValidator extends AbstractValidator<CreateUserCommand> {
 *   constructor() {
 *     super();
 *     this.ruleFor(x => x.email).notEmpty().emailAddress();
 *     this.ruleFor(x => x.name).notEmpty().minLength(2).maxLength(100);
 *     this.ruleFor(x => x.age).greaterThan(0).lessThan(150);
 *   }
 * }
 * ```
 */
export abstract class AbstractValidator<TRequest> implements IValidator<TRequest> {
  private rules: ValidationRule<TRequest>[] = [];
  private currentCondition?: (request: TRequest) => boolean;

  protected ruleFor<TProperty>(
    selector: (request: TRequest) => TProperty,
  ): RuleBuilder<TRequest, TProperty> {
    const propertyName = this.extractPropertyName(selector);
    const builder = new RuleBuilder<TRequest, TProperty>(this.rules, selector, propertyName);
    if (this.currentCondition) {
      this.rules[this.rules.length - 1].condition = this.currentCondition;
    }
    return builder;
  }

  /**
   * Create rules that apply to each element of an array property.
   * Failures are indexed as `propertyName[0]`, `propertyName[1]`, etc.
   */
  protected ruleForEach<TElement>(
    selector: (request: TRequest) => TElement[],
  ): RuleBuilder<TRequest, TElement> {
    const propertyName = this.extractPropertyName(selector);
    const builder = new RuleBuilder<TRequest, TElement>(
      this.rules,
      selector as any,
      propertyName,
      true,
    );
    if (this.currentCondition) {
      this.rules[this.rules.length - 1].condition = this.currentCondition;
    }
    return builder;
  }

  private extractPropertyName(selector: Function): string {
    const fnStr = selector.toString();

    const arrowMatch = fnStr.match(/(?:\w+|\(\w+\))\s*=>\s*\w+\.(.+?)(?:\s*$|\s*;|\s*\))/);
    if (arrowMatch) {
      const fullPath = arrowMatch[1].trim();
      const parts = fullPath.split('.');
      return parts[parts.length - 1];
    }

    const dotMatch = fnStr.match(/\.(\w+)\s*(?:$|;|\))/);
    if (dotMatch) {
      return dotMatch[1];
    }

    return 'unknown';
  }

  /**
   * Applies a condition to a group of rules.
   * All rules defined in the callback will only execute when the condition is true.
   */
  protected When(
    condition: (request: TRequest) => boolean,
    configure: () => void,
  ): this {
    const previousCondition = this.currentCondition;
    this.currentCondition = condition;
    configure();
    this.currentCondition = previousCondition;
    return this;
  }

  /**
   * Applies a condition to a group of rules (opposite of When).
   */
  protected Unless(
    condition: (request: TRequest) => boolean,
    configure: () => void,
  ): this {
    return this.When((request) => !condition(request), configure);
  }

  /**
   * Validate the request. Returns a promise to support async validators.
   */
  async validate(request: TRequest): Promise<ValidationFailure[]> {
    const failures: ValidationFailure[] = [];

    for (const rule of this.rules) {
      if (rule.condition && !rule.condition(request)) {
        continue;
      }

      if (rule.isForEach) {
        const array = rule.selector(request);
        if (!Array.isArray(array)) continue;
        for (let i = 0; i < array.length; i++) {
          const elementFailures = await this.validateValue(
            array[i],
            request,
            rule,
            `${rule.propertyName}[${i}]`,
          );
          failures.push(...elementFailures);
        }
      } else {
        const value = rule.selector(request);
        const ruleFailures = await this.validateValue(value, request, rule, rule.propertyName);
        failures.push(...ruleFailures);
      }
    }

    return failures;
  }

  /**
   * Synchronous validation. Throws if any async validators are encountered.
   */
  validateSync(request: TRequest): ValidationFailure[] {
    const failures: ValidationFailure[] = [];

    for (const rule of this.rules) {
      if (rule.condition && !rule.condition(request)) {
        continue;
      }

      if (rule.isForEach) {
        const array = rule.selector(request);
        if (!Array.isArray(array)) continue;
        for (let i = 0; i < array.length; i++) {
          const elementFailures = this.validateValueSync(
            array[i],
            request,
            rule,
            `${rule.propertyName}[${i}]`,
          );
          failures.push(...elementFailures);
        }
      } else {
        const value = rule.selector(request);
        const ruleFailures = this.validateValueSync(value, request, rule, rule.propertyName);
        failures.push(...ruleFailures);
      }
    }

    return failures;
  }

  private async validateValue(
    value: any,
    request: TRequest,
    rule: ValidationRule<TRequest>,
    propertyName: string,
  ): Promise<ValidationFailure[]> {
    const failures: ValidationFailure[] = [];

    for (const validator of rule.validators) {
      if (validator.condition && !validator.condition(request)) {
        continue;
      }

      // Handle child validators (setValidator)
      const childValidator = (validator as any)._childValidator as IValidator<any> | undefined;
      if (childValidator) {
        const parentProp = (validator as any)._parentPropertyName as string;
        const childFailures = await childValidator.validate(value);
        for (const cf of childFailures) {
          failures.push({
            ...cf,
            propertyName: `${parentProp}.${cf.propertyName}`,
          });
        }
        continue;
      }

      const result = validator.isValid(value, request);
      const isValid = result instanceof Promise ? await result : result;

      if (!isValid) {
        failures.push({
          propertyName,
          errorMessage: validator.getMessage(propertyName, value),
          attemptedValue: value,
          errorCode: validator.errorCode,
          severity: validator.severity || 'error',
        });
      }
    }

    return failures;
  }

  private validateValueSync(
    value: any,
    request: TRequest,
    rule: ValidationRule<TRequest>,
    propertyName: string,
  ): ValidationFailure[] {
    const failures: ValidationFailure[] = [];

    for (const validator of rule.validators) {
      if (validator.condition && !validator.condition(request)) {
        continue;
      }

      // Handle child validators (setValidator)
      const childValidator = (validator as any)._childValidator as IValidator<any> | undefined;
      if (childValidator) {
        const parentProp = (validator as any)._parentPropertyName as string;
        const result = childValidator.validate(value);
        if (result instanceof Promise) {
          throw new Error(
            'Cannot use validateSync() with async child validators. Use validate() instead.',
          );
        }
        for (const cf of result) {
          failures.push({
            ...cf,
            propertyName: `${parentProp}.${cf.propertyName}`,
          });
        }
        continue;
      }

      const result = validator.isValid(value, request);
      if (result instanceof Promise) {
        throw new Error(
          'Cannot use validateSync() with async validators. Use validate() instead.',
        );
      }

      if (!result) {
        failures.push({
          propertyName,
          errorMessage: validator.getMessage(propertyName, value),
          attemptedValue: value,
          errorCode: validator.errorCode,
          severity: validator.severity || 'error',
        });
      }
    }

    return failures;
  }
}
