import type { PropertyValidator } from '../interfaces/property-validator.interface.js';
import type { ValidationFailure } from '../interfaces/validation-failure.interface.js';
import type { IValidator } from '../interfaces/validator.interface.js';

/**
 * Internal validation rule.
 */
export interface ValidationRule<TRequest> {
  selector: (request: TRequest) => any;
  propertyName: string;
  validators: PropertyValidator<TRequest>[];
  condition?: (request: TRequest) => boolean;
  isForEach?: boolean;
}

/**
 * Fluent rule builder for validation rules.
 *
 * @example
 * ```typescript
 * this.ruleFor(x => x.name).notEmpty().maxLength(100);
 * this.ruleFor(x => x.email).notEmpty().emailAddress();
 * this.ruleFor(x => x.age).greaterThan(0).lessThan(150);
 * ```
 */
export class RuleBuilder<TRequest, TProperty> {
  constructor(
    private rules: ValidationRule<TRequest>[],
    private selector: (request: TRequest) => TProperty,
    private propertyName: string,
    isForEach?: boolean,
  ) {
    this.rules.push({
      selector,
      propertyName,
      validators: [],
      isForEach,
    });
  }

  private get currentRule(): ValidationRule<TRequest> {
    return this.rules[this.rules.length - 1];
  }

  // --- Core validators ---

  notEmpty(message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => value !== null && value !== undefined && value !== '',
      getMessage: (prop) => message || `${prop} must not be empty`,
      errorCode: 'NotEmpty',
    });
    return this;
  }

  notNull(message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => value !== null && value !== undefined,
      getMessage: (prop) => message || `${prop} must not be null`,
      errorCode: 'NotNull',
    });
    return this;
  }

  empty(message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => value === null || value === undefined || value === '',
      getMessage: (prop) => message || `${prop} must be empty`,
      errorCode: 'Empty',
    });
    return this;
  }

  null(message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => value === null,
      getMessage: (prop) => message || `${prop} must be null`,
      errorCode: 'Null',
    });
    return this;
  }

  // --- String validators ---

  minLength(length: number, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => typeof value === 'string' && value.length >= length,
      getMessage: (prop) => message || `${prop} must be at least ${length} characters`,
      errorCode: 'MinLength',
    });
    return this;
  }

  maxLength(length: number, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => typeof value === 'string' && value.length <= length,
      getMessage: (prop) => message || `${prop} must not exceed ${length} characters`,
      errorCode: 'MaxLength',
    });
    return this;
  }

  length(exact: number, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => typeof value === 'string' && value.length === exact,
      getMessage: (prop) => message || `${prop} must be exactly ${exact} characters`,
      errorCode: 'Length',
    });
    return this;
  }

  emailAddress(message?: string): this {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    this.currentRule.validators.push({
      isValid: (value) => typeof value === 'string' && emailRegex.test(value),
      getMessage: (prop) => message || `${prop} must be a valid email address`,
      errorCode: 'EmailAddress',
    });
    return this;
  }

  matches(pattern: RegExp, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => typeof value === 'string' && pattern.test(value),
      getMessage: (prop) => message || `${prop} has an invalid format`,
      errorCode: 'Matches',
    });
    return this;
  }

  creditCard(message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => {
        if (typeof value !== 'string') return false;
        const digits = value.replace(/[\s-]/g, '');
        if (!/^\d{13,19}$/.test(digits)) return false;
        // Luhn algorithm
        let sum = 0;
        let double = false;
        for (let i = digits.length - 1; i >= 0; i--) {
          let digit = parseInt(digits[i], 10);
          if (double) {
            digit *= 2;
            if (digit > 9) digit -= 9;
          }
          sum += digit;
          double = !double;
        }
        return sum % 10 === 0;
      },
      getMessage: (prop) => message || `${prop} must be a valid credit card number`,
      errorCode: 'CreditCard',
    });
    return this;
  }

  isUrl(message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => {
        if (typeof value !== 'string') return false;
        try {
          new URL(value);
          return true;
        } catch {
          return false;
        }
      },
      getMessage: (prop) => message || `${prop} must be a valid URL`,
      errorCode: 'IsUrl',
    });
    return this;
  }

  // --- Numeric validators ---

  greaterThan(threshold: number, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => typeof value === 'number' && value > threshold,
      getMessage: (prop) => message || `${prop} must be greater than ${threshold}`,
      errorCode: 'GreaterThan',
    });
    return this;
  }

  greaterThanOrEqualTo(threshold: number, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => typeof value === 'number' && value >= threshold,
      getMessage: (prop) => message || `${prop} must be greater than or equal to ${threshold}`,
      errorCode: 'GreaterThanOrEqualTo',
    });
    return this;
  }

  lessThan(threshold: number, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => typeof value === 'number' && value < threshold,
      getMessage: (prop) => message || `${prop} must be less than ${threshold}`,
      errorCode: 'LessThan',
    });
    return this;
  }

  lessThanOrEqualTo(threshold: number, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => typeof value === 'number' && value <= threshold,
      getMessage: (prop) => message || `${prop} must be less than or equal to ${threshold}`,
      errorCode: 'LessThanOrEqualTo',
    });
    return this;
  }

  inclusiveBetween(from: number, to: number, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => typeof value === 'number' && value >= from && value <= to,
      getMessage: (prop) => message || `${prop} must be between ${from} and ${to} (inclusive)`,
      errorCode: 'InclusiveBetween',
    });
    return this;
  }

  exclusiveBetween(from: number, to: number, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => typeof value === 'number' && value > from && value < to,
      getMessage: (prop) => message || `${prop} must be between ${from} and ${to} (exclusive)`,
      errorCode: 'ExclusiveBetween',
    });
    return this;
  }

  scalePrecision(scale: number, precision: number, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => {
        if (typeof value !== 'number' || !isFinite(value)) return false;
        const str = value.toString();
        const parts = str.split('.');
        const integerDigits = parts[0].replace('-', '').length;
        const decimalDigits = parts[1]?.length || 0;
        return decimalDigits <= scale && integerDigits <= (precision - scale);
      },
      getMessage: (prop) => message || `${prop} must not have more than ${scale} decimal places and ${precision} total digits`,
      errorCode: 'ScalePrecision',
    });
    return this;
  }

  // --- Comparison validators ---

  equalTo<K extends keyof TRequest>(
    otherSelector: K | ((request: TRequest) => any),
    message?: string,
  ): this {
    this.currentRule.validators.push({
      isValid: (value, request) => {
        const otherValue = typeof otherSelector === 'function'
          ? (otherSelector as (request: TRequest) => any)(request)
          : request[otherSelector as K];
        return value === otherValue;
      },
      getMessage: (prop) => message || `${prop} must be equal to the compared value`,
      errorCode: 'EqualTo',
    });
    return this;
  }

  notEqual(comparisonValue: TProperty, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => value !== comparisonValue,
      getMessage: (prop) => message || `${prop} must not equal '${comparisonValue}'`,
      errorCode: 'NotEqual',
    });
    return this;
  }

  // --- Enum ---

  isInEnum(enumType: Record<string, unknown>, message?: string): this {
    this.currentRule.validators.push({
      isValid: (value) => Object.values(enumType).includes(value),
      getMessage: (prop) => message || `${prop} must be a valid enum value`,
      errorCode: 'IsInEnum',
    });
    return this;
  }

  // --- Custom validators ---

  must(
    predicate: (value: TProperty, request: TRequest) => boolean,
    message: string,
  ): this {
    this.currentRule.validators.push({
      isValid: predicate,
      getMessage: () => message,
      errorCode: 'Must',
    });
    return this;
  }

  mustAsync(
    predicate: (value: TProperty, request: TRequest) => Promise<boolean>,
    message: string,
  ): this {
    this.currentRule.validators.push({
      isValid: predicate,
      getMessage: () => message,
      errorCode: 'MustAsync',
    });
    return this;
  }

  /**
   * Plug in a custom PropertyValidator instance.
   */
  addValidator(validator: PropertyValidator<TRequest>): this {
    this.currentRule.validators.push(validator);
    return this;
  }

  /**
   * Delegate validation of this property to another AbstractValidator.
   * Child validator failures get property names prefixed with the parent property name.
   */
  setValidator(validator: IValidator<TProperty>): this {
    const parentPropName = this.propertyName;
    this.currentRule.validators.push({
      isValid: () => true, // Actual validation is handled via the _childValidator
      getMessage: () => '',
      errorCode: 'SetValidator',
      _childValidator: validator,
      _parentPropertyName: parentPropName,
    } as any);
    return this;
  }

  // --- Modifiers ---

  withMessage(message: string): this {
    const lastValidator = this.currentRule.validators[this.currentRule.validators.length - 1];
    if (lastValidator) {
      lastValidator.getMessage = () => message;
    }
    return this;
  }

  withErrorCode(code: string): this {
    const lastValidator = this.currentRule.validators[this.currentRule.validators.length - 1];
    if (lastValidator) {
      lastValidator.errorCode = code;
    }
    return this;
  }

  withSeverity(severity: 'error' | 'warning' | 'info'): this {
    const lastValidator = this.currentRule.validators[this.currentRule.validators.length - 1];
    if (lastValidator) {
      lastValidator.severity = severity;
    }
    return this;
  }

  when(condition: (request: TRequest) => boolean): this {
    const lastValidator = this.currentRule.validators[this.currentRule.validators.length - 1];
    if (lastValidator) {
      lastValidator.condition = condition;
    }
    return this;
  }

  unless(condition: (request: TRequest) => boolean): this {
    return this.when((request) => !condition(request));
  }
}
