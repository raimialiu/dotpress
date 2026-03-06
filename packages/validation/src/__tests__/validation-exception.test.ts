import { describe, it, expect } from 'vitest';
import { ValidationException } from '../exceptions/validation.exception.js';

describe('ValidationException', () => {
  it('should format error message', () => {
    const ex = new ValidationException([
      { propertyName: 'name', errorMessage: 'Name is required' },
      { propertyName: 'email', errorMessage: 'Email is invalid' },
    ]);
    expect(ex.message).toContain('name: Name is required');
    expect(ex.message).toContain('email: Email is invalid');
    expect(ex.name).toBe('ValidationException');
  });

  it('should group errors by property', () => {
    const ex = new ValidationException([
      { propertyName: 'email', errorMessage: 'Email is required' },
      { propertyName: 'email', errorMessage: 'Email is invalid' },
      { propertyName: 'name', errorMessage: 'Name is required' },
    ]);
    const byProperty = ex.getErrorsByProperty();
    expect(byProperty.email).toHaveLength(2);
    expect(byProperty.name).toHaveLength(1);
  });

  it('should produce API response format', () => {
    const ex = new ValidationException([
      { propertyName: 'name', errorMessage: 'Name is required' },
    ]);
    const response = ex.toResponse();
    expect(response.message).toBe('Validation failed');
    expect(response.errors.name).toEqual(['Name is required']);
  });
});
