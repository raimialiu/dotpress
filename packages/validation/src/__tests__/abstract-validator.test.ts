import { describe, it, expect } from 'vitest';
import { AbstractValidator } from '../validators/abstract-validator.js';
import type { PropertyValidator } from '../interfaces/property-validator.interface.js';

interface CreateUserRequest {
  name: string;
  email: string;
  age: number;
  isBusinessCustomer: boolean;
  companyName: string;
  address?: { city: string; zip: string };
  tags?: string[];
}

const makeUser = (overrides: Partial<CreateUserRequest> = {}): CreateUserRequest => ({
  name: 'Alice',
  email: 'alice@test.com',
  age: 25,
  isBusinessCustomer: false,
  companyName: '',
  ...overrides,
});

class BasicValidator extends AbstractValidator<CreateUserRequest> {
  constructor() {
    super();
    this.ruleFor(x => x.name).notEmpty().minLength(2).maxLength(100);
    this.ruleFor(x => x.email).notEmpty().emailAddress();
    this.ruleFor(x => x.age).greaterThan(0).lessThan(150);
  }
}

describe('AbstractValidator', () => {
  it('should pass validation for valid data', async () => {
    const failures = await new BasicValidator().validate(makeUser());
    expect(failures).toHaveLength(0);
  });

  it('should fail validation for empty name', async () => {
    const failures = await new BasicValidator().validate(makeUser({ name: '' }));
    expect(failures.length).toBeGreaterThan(0);
    expect(failures[0].propertyName).toBe('name');
    expect(failures[0].errorCode).toBe('NotEmpty');
  });

  it('should fail for short name', async () => {
    const failures = await new BasicValidator().validate(makeUser({ name: 'A' }));
    expect(failures.some(f => f.errorCode === 'MinLength')).toBe(true);
  });

  it('should fail for invalid email', async () => {
    const failures = await new BasicValidator().validate(makeUser({ email: 'not-email' }));
    expect(failures.some(f => f.errorCode === 'EmailAddress')).toBe(true);
  });

  it('should fail for invalid age', async () => {
    const failures = await new BasicValidator().validate(makeUser({ age: -1 }));
    expect(failures.some(f => f.propertyName === 'age')).toBe(true);
  });

  it('should collect multiple failures', async () => {
    const failures = await new BasicValidator().validate(makeUser({ name: '', email: 'bad', age: -1 }));
    expect(failures.length).toBeGreaterThanOrEqual(3);
  });

  describe('When/Unless (group conditions)', () => {
    class ConditionalValidator extends AbstractValidator<CreateUserRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.name).notEmpty();
        this.When(x => x.isBusinessCustomer, () => {
          this.ruleFor(x => x.companyName).notEmpty();
        });
      }
    }

    it('skips conditional rules when condition is false', async () => {
      const failures = await new ConditionalValidator().validate(makeUser());
      expect(failures).toHaveLength(0);
    });

    it('applies conditional rules when condition is true', async () => {
      const failures = await new ConditionalValidator().validate(
        makeUser({ isBusinessCustomer: true, companyName: '' }),
      );
      expect(failures.some(f => f.propertyName === 'companyName')).toBe(true);
    });
  });

  describe('addValidator (pluggable custom validators)', () => {
    const phoneValidator: PropertyValidator = {
      isValid: (value) => typeof value === 'string' && /^\+?\d{10,15}$/.test(value),
      getMessage: (prop) => `${prop} must be a valid phone number`,
      errorCode: 'PhoneNumber',
    };

    class PhoneRequest { constructor(public phone: string) {} }
    class PhoneValidator extends AbstractValidator<PhoneRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.phone).addValidator(phoneValidator);
      }
    }

    it('passes with valid phone', async () => {
      expect(await new PhoneValidator().validate(new PhoneRequest('+1234567890'))).toHaveLength(0);
    });
    it('fails with invalid phone', async () => {
      const f = await new PhoneValidator().validate(new PhoneRequest('abc'));
      expect(f[0].errorCode).toBe('PhoneNumber');
    });
  });

  describe('setValidator (nested object validation)', () => {
    class AddressValidator extends AbstractValidator<{ city: string; zip: string }> {
      constructor() {
        super();
        this.ruleFor(x => x.city).notEmpty();
        this.ruleFor(x => x.zip).notEmpty().length(5);
      }
    }

    class UserWithAddressValidator extends AbstractValidator<CreateUserRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.name).notEmpty();
        this.ruleFor(x => x.address).setValidator(new AddressValidator());
      }
    }

    it('prefixes child failures with parent property name', async () => {
      const failures = await new UserWithAddressValidator().validate(
        makeUser({ address: { city: '', zip: '12' } }),
      );
      expect(failures.some(f => f.propertyName === 'address.city')).toBe(true);
      expect(failures.some(f => f.propertyName === 'address.zip')).toBe(true);
    });

    it('passes with valid nested object', async () => {
      const failures = await new UserWithAddressValidator().validate(
        makeUser({ address: { city: 'NYC', zip: '10001' } }),
      );
      expect(failures).toHaveLength(0);
    });
  });

  describe('ruleForEach (collection validation)', () => {
    class TagValidator extends AbstractValidator<CreateUserRequest> {
      constructor() {
        super();
        this.ruleForEach(x => x.tags!).notEmpty().minLength(2);
      }
    }

    it('passes for valid array elements', async () => {
      const failures = await new TagValidator().validate(makeUser({ tags: ['valid', 'tags'] }));
      expect(failures).toHaveLength(0);
    });

    it('fails with indexed property names', async () => {
      const failures = await new TagValidator().validate(makeUser({ tags: ['ok', '', 'x'] }));
      expect(failures.some(f => f.propertyName === 'tags[1]' && f.errorCode === 'NotEmpty')).toBe(true);
      expect(failures.some(f => f.propertyName === 'tags[2]' && f.errorCode === 'MinLength')).toBe(true);
    });
  });

  describe('validateSync', () => {
    it('works for synchronous validators', () => {
      const failures = new BasicValidator().validateSync(makeUser({ name: '' }));
      expect(failures.length).toBeGreaterThan(0);
    });

    it('throws for async validators', () => {
      class AsyncValidator extends AbstractValidator<CreateUserRequest> {
        constructor() {
          super();
          this.ruleFor(x => x.name).mustAsync(async (v) => v.length > 0, 'required');
        }
      }
      expect(() => new AsyncValidator().validateSync(makeUser({ name: '' }))).toThrow(
        'Cannot use validateSync() with async validators',
      );
    });
  });
});
