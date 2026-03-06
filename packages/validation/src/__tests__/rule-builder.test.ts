import { describe, it, expect } from 'vitest';
import { AbstractValidator } from '../validators/abstract-validator.js';

interface TestRequest {
  name: string;
  email: string;
  age: number;
  score: number;
  password: string;
  confirmPassword: string;
  website: string;
  cardNumber: string;
  zipCode: string;
  status: string;
  amount: number;
  value: string | null;
}

const makeRequest = (overrides: Partial<TestRequest> = {}): TestRequest => ({
  name: 'Alice',
  email: 'alice@test.com',
  age: 25,
  score: 85,
  password: 'secret123',
  confirmPassword: 'secret123',
  website: 'https://example.com',
  cardNumber: '4111111111111111',
  zipCode: '12345',
  status: 'active',
  amount: 10.5,
  value: 'test',
  ...overrides,
});

describe('RuleBuilder', () => {
  describe('notEmpty', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() { super(); this.ruleFor(x => x.name).notEmpty(); }
    }
    it('passes for non-empty', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails for empty string', async () => {
      const f = await new V().validate(makeRequest({ name: '' }));
      expect(f[0].errorCode).toBe('NotEmpty');
    });
    it('fails for null', async () => {
      const f = await new V().validate(makeRequest({ name: null as any }));
      expect(f).toHaveLength(1);
    });
  });

  describe('notNull', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() { super(); this.ruleFor(x => x.value).notNull(); }
    }
    it('passes for non-null', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails for null', async () => {
      const f = await new V().validate(makeRequest({ value: null }));
      expect(f[0].errorCode).toBe('NotNull');
    });
  });

  describe('empty', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() { super(); this.ruleFor(x => x.name).empty(); }
    }
    it('passes for empty string', async () => {
      expect(await new V().validate(makeRequest({ name: '' }))).toHaveLength(0);
    });
    it('fails for non-empty', async () => {
      const f = await new V().validate(makeRequest());
      expect(f[0].errorCode).toBe('Empty');
    });
  });

  describe('null', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() { super(); this.ruleFor(x => x.value).null(); }
    }
    it('passes for null', async () => {
      expect(await new V().validate(makeRequest({ value: null }))).toHaveLength(0);
    });
    it('fails for non-null', async () => {
      const f = await new V().validate(makeRequest());
      expect(f[0].errorCode).toBe('Null');
    });
  });

  describe('minLength / maxLength / length', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.name).minLength(2).maxLength(10);
        this.ruleFor(x => x.zipCode).length(5);
      }
    }
    it('passes within range', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails minLength', async () => {
      const f = await new V().validate(makeRequest({ name: 'A' }));
      expect(f.some(x => x.errorCode === 'MinLength')).toBe(true);
    });
    it('fails maxLength', async () => {
      const f = await new V().validate(makeRequest({ name: 'A'.repeat(11) }));
      expect(f.some(x => x.errorCode === 'MaxLength')).toBe(true);
    });
    it('fails exact length', async () => {
      const f = await new V().validate(makeRequest({ zipCode: '123' }));
      expect(f.some(x => x.errorCode === 'Length')).toBe(true);
    });
  });

  describe('emailAddress', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() { super(); this.ruleFor(x => x.email).emailAddress(); }
    }
    it('passes for valid email', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails for invalid email', async () => {
      const f = await new V().validate(makeRequest({ email: 'not-email' }));
      expect(f[0].errorCode).toBe('EmailAddress');
    });
  });

  describe('matches', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() { super(); this.ruleFor(x => x.zipCode).matches(/^\d{5}$/); }
    }
    it('passes for matching pattern', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails for non-matching', async () => {
      const f = await new V().validate(makeRequest({ zipCode: 'abc' }));
      expect(f[0].errorCode).toBe('Matches');
    });
  });

  describe('greaterThan / lessThan', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.age).greaterThan(0).lessThan(150);
      }
    }
    it('passes in range', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails greaterThan', async () => {
      const f = await new V().validate(makeRequest({ age: -1 }));
      expect(f.some(x => x.errorCode === 'GreaterThan')).toBe(true);
    });
    it('fails lessThan', async () => {
      const f = await new V().validate(makeRequest({ age: 200 }));
      expect(f.some(x => x.errorCode === 'LessThan')).toBe(true);
    });
  });

  describe('greaterThanOrEqualTo / lessThanOrEqualTo', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.age).greaterThanOrEqualTo(18).lessThanOrEqualTo(65);
      }
    }
    it('passes at boundaries', async () => {
      expect(await new V().validate(makeRequest({ age: 18 }))).toHaveLength(0);
      expect(await new V().validate(makeRequest({ age: 65 }))).toHaveLength(0);
    });
    it('fails below minimum', async () => {
      const f = await new V().validate(makeRequest({ age: 17 }));
      expect(f[0].errorCode).toBe('GreaterThanOrEqualTo');
    });
    it('fails above maximum', async () => {
      const f = await new V().validate(makeRequest({ age: 66 }));
      expect(f[0].errorCode).toBe('LessThanOrEqualTo');
    });
  });

  describe('inclusiveBetween / exclusiveBetween', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.score).inclusiveBetween(0, 100);
        this.ruleFor(x => x.age).exclusiveBetween(0, 150);
      }
    }
    it('passes within ranges', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('inclusiveBetween includes boundaries', async () => {
      expect(await new V().validate(makeRequest({ score: 0 }))).toHaveLength(0);
      expect(await new V().validate(makeRequest({ score: 100 }))).toHaveLength(0);
    });
    it('inclusiveBetween fails outside', async () => {
      const f = await new V().validate(makeRequest({ score: 101 }));
      expect(f.some(x => x.errorCode === 'InclusiveBetween')).toBe(true);
    });
    it('exclusiveBetween excludes boundaries', async () => {
      const f = await new V().validate(makeRequest({ age: 0 }));
      expect(f.some(x => x.errorCode === 'ExclusiveBetween')).toBe(true);
    });
  });

  describe('equalTo', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.confirmPassword).equalTo(
          (x: TestRequest) => x.password,
        );
      }
    }
    it('passes when equal', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails when not equal', async () => {
      const f = await new V().validate(makeRequest({ confirmPassword: 'different' }));
      expect(f[0].errorCode).toBe('EqualTo');
    });
  });

  describe('notEqual', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() { super(); this.ruleFor(x => x.status).notEqual('banned'); }
    }
    it('passes when different', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails when equal', async () => {
      const f = await new V().validate(makeRequest({ status: 'banned' }));
      expect(f[0].errorCode).toBe('NotEqual');
    });
  });

  describe('isInEnum', () => {
    enum Status { Active = 'active', Inactive = 'inactive' }
    class V extends AbstractValidator<TestRequest> {
      constructor() { super(); this.ruleFor(x => x.status).isInEnum(Status); }
    }
    it('passes for valid enum value', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails for invalid enum value', async () => {
      const f = await new V().validate(makeRequest({ status: 'deleted' }));
      expect(f[0].errorCode).toBe('IsInEnum');
    });
  });

  describe('creditCard', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() { super(); this.ruleFor(x => x.cardNumber).creditCard(); }
    }
    it('passes for valid card (Luhn)', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails for invalid card', async () => {
      const f = await new V().validate(makeRequest({ cardNumber: '1234567890123456' }));
      expect(f[0].errorCode).toBe('CreditCard');
    });
  });

  describe('isUrl', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() { super(); this.ruleFor(x => x.website).isUrl(); }
    }
    it('passes for valid URL', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails for invalid URL', async () => {
      const f = await new V().validate(makeRequest({ website: 'not a url' }));
      expect(f[0].errorCode).toBe('IsUrl');
    });
  });

  describe('scalePrecision', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() { super(); this.ruleFor(x => x.amount).scalePrecision(2, 5); }
    }
    it('passes for valid precision', async () => {
      expect(await new V().validate(makeRequest({ amount: 123.45 }))).toHaveLength(0);
    });
    it('fails for too many decimal places', async () => {
      const f = await new V().validate(makeRequest({ amount: 1.234 }));
      expect(f[0].errorCode).toBe('ScalePrecision');
    });
    it('fails for too many total digits', async () => {
      const f = await new V().validate(makeRequest({ amount: 12345.1 }));
      expect(f[0].errorCode).toBe('ScalePrecision');
    });
  });

  describe('must', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.name).must(v => v !== 'admin', 'Name cannot be admin');
      }
    }
    it('passes for valid', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails for invalid', async () => {
      const f = await new V().validate(makeRequest({ name: 'admin' }));
      expect(f[0].errorMessage).toBe('Name cannot be admin');
    });
  });

  describe('mustAsync', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.name).mustAsync(
          async (v) => v !== 'taken',
          'Name is already taken',
        );
      }
    }
    it('passes for valid', async () => {
      expect(await new V().validate(makeRequest())).toHaveLength(0);
    });
    it('fails for invalid', async () => {
      const f = await new V().validate(makeRequest({ name: 'taken' }));
      expect(f[0].errorMessage).toBe('Name is already taken');
    });
  });

  describe('withMessage / withErrorCode / withSeverity', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.name)
          .notEmpty()
          .withMessage('Custom message')
          .withErrorCode('CUSTOM')
          .withSeverity('warning');
      }
    }
    it('applies custom message, code, and severity', async () => {
      const f = await new V().validate(makeRequest({ name: '' }));
      expect(f[0].errorMessage).toBe('Custom message');
      expect(f[0].errorCode).toBe('CUSTOM');
      expect(f[0].severity).toBe('warning');
    });
  });

  describe('when / unless', () => {
    class V extends AbstractValidator<TestRequest> {
      constructor() {
        super();
        this.ruleFor(x => x.name)
          .minLength(5)
          .when(x => x.age >= 18);
        this.ruleFor(x => x.email)
          .emailAddress()
          .unless(x => x.age < 13);
      }
    }
    it('skips rule when condition is false', async () => {
      expect(await new V().validate(makeRequest({ name: 'Al', age: 10 }))).toHaveLength(0);
    });
    it('applies rule when condition is true', async () => {
      const f = await new V().validate(makeRequest({ name: 'Al', age: 18 }));
      expect(f.some(x => x.errorCode === 'MinLength')).toBe(true);
    });
    it('unless skips when condition is true', async () => {
      expect(await new V().validate(makeRequest({ email: 'bad', age: 10 }))).toHaveLength(0);
    });
  });
});
