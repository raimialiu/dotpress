import { describe, it, expect } from 'vitest';
import { ErrorOr } from '../errors/error-or.js';
import { AppError } from '../errors/app-error.js';

describe('ErrorOr', () => {
  it('should create a success result', () => {
    const result = ErrorOr.success(42);
    expect(result.isError).toBe(false);
    expect(result.value).toBe(42);
  });

  it('should create a failure result', () => {
    const error = AppError.failure('ERR', 'Something failed');
    const result = ErrorOr.failure<number>(error);
    expect(result.isError).toBe(true);
    expect(result.firstError.code).toBe('ERR');
  });

  it('should throw when accessing value on error', () => {
    const result = ErrorOr.failure<number>(AppError.failure('ERR', 'fail'));
    expect(() => result.value).toThrow();
  });

  it('should throw when accessing firstError on success', () => {
    const result = ErrorOr.success(42);
    expect(() => result.firstError).toThrow();
  });

  it('should match success', () => {
    const result = ErrorOr.success(42);
    const output = result.match(
      (v) => `value: ${v}`,
      (e) => `error: ${e[0].code}`,
    );
    expect(output).toBe('value: 42');
  });

  it('should match error', () => {
    const result = ErrorOr.failure<number>(AppError.validation('VAL', 'invalid'));
    const output = result.match(
      (v) => `value: ${v}`,
      (e) => `error: ${e[0].code}`,
    );
    expect(output).toBe('error: VAL');
  });
});
