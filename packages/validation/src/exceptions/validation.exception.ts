import type { ValidationFailure } from '../interfaces/validation-failure.interface.js';

/**
 * Exception thrown when validation fails.
 */
export class ValidationException extends Error {
  constructor(public readonly failures: ValidationFailure[]) {
    super(ValidationException.formatMessage(failures));
    this.name = 'ValidationException';
  }

  private static formatMessage(failures: ValidationFailure[]): string {
    const errorMessages = failures.map((f) => `${f.propertyName}: ${f.errorMessage}`);
    return `Validation failed:\n${errorMessages.join('\n')}`;
  }

  getErrorsByProperty(): Record<string, string[]> {
    const errors: Record<string, string[]> = {};
    for (const failure of this.failures) {
      if (!errors[failure.propertyName]) {
        errors[failure.propertyName] = [];
      }
      errors[failure.propertyName].push(failure.errorMessage);
    }
    return errors;
  }

  toResponse(): { message: string; errors: Record<string, string[]> } {
    return {
      message: 'Validation failed',
      errors: this.getErrorsByProperty(),
    };
  }
}
