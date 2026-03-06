/**
 * Public interface for pluggable property validators.
 * Implement this to create reusable custom validators that can be
 * plugged into a RuleBuilder via `addValidator()`.
 */
export interface PropertyValidator<TRequest = any> {
  isValid(value: any, request: TRequest): boolean | Promise<boolean>;
  getMessage(propertyName: string, value: any): string;
  errorCode?: string;
  severity?: 'error' | 'warning' | 'info';
  condition?: (request: TRequest) => boolean;
}
