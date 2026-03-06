/**
 * Validation error details.
 */
export interface ValidationFailure {
  propertyName: string;
  errorMessage: string;
  attemptedValue?: unknown;
  errorCode?: string;
  severity?: 'error' | 'warning' | 'info';
}
