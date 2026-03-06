# @dotpress/validation

Standalone fluent validation library inspired by .NET's FluentValidation. Zero runtime dependencies -- works with or without the rest of the Dotpress framework.

## Installation

```bash
npm install @dotpress/validation
```

## Usage

```typescript
import { AbstractValidator } from '@dotpress/validation';

interface CreateUserRequest {
  name: string;
  email: string;
  age: number;
  password: string;
}

class CreateUserValidator extends AbstractValidator<CreateUserRequest> {
  constructor() {
    super();
    this.ruleFor(x => x.name).notEmpty().minLength(2).maxLength(100);
    this.ruleFor(x => x.email).notEmpty().emailAddress();
    this.ruleFor(x => x.age).greaterThanOrEqualTo(18).lessThan(150);
    this.ruleFor(x => x.password).notEmpty().minLength(8)
      .must(p => /[A-Z]/.test(p)).withMessage('Must contain an uppercase letter');
  }
}

const validator = new CreateUserValidator();
const result = await validator.validate({ name: '', email: 'bad', age: 10, password: 'short' });

if (!result.isValid) {
  console.log(result.errors); // ValidationFailure[]
}
```

### Built-in Rules

| Rule | Description |
|---|---|
| `notEmpty()` | Not null/undefined/empty string |
| `notNull()` | Not null/undefined |
| `empty()` | Must be empty/null/undefined |
| `null()` | Must be null/undefined |
| `minLength(n)` | Minimum string length |
| `maxLength(n)` | Maximum string length |
| `length(min, max)` | String length between min and max |
| `emailAddress()` | Valid email format |
| `matches(regex)` | Match a regular expression |
| `creditCard()` | Valid credit card (Luhn check) |
| `isUrl()` | Valid URL format |
| `greaterThan(n)` | Greater than a number |
| `greaterThanOrEqualTo(n)` | Greater than or equal |
| `lessThan(n)` | Less than a number |
| `lessThanOrEqualTo(n)` | Less than or equal |
| `inclusiveBetween(min, max)` | Between min and max (inclusive) |
| `exclusiveBetween(min, max)` | Between min and max (exclusive) |
| `scalePrecision(scale, precision)` | Decimal precision check |
| `equalTo(value)` | Equal to a value |
| `notEqual(value)` | Not equal to a value |
| `isInEnum(enum)` | Value is a member of an enum |
| `must(predicate)` | Custom sync predicate |
| `mustAsync(predicate)` | Custom async predicate |

### Conditional Rules

```typescript
this.ruleFor(x => x.company).notEmpty().when(x => x.role === 'employee');
this.ruleFor(x => x.reason).notEmpty().unless(x => x.approved);
```

### Nested & Collection Validation

```typescript
this.ruleFor(x => x.address).setValidator(new AddressValidator());
this.ruleForEach(x => x.items).setValidator(new OrderItemValidator());
```

### Custom Validators

```typescript
this.ruleFor(x => x.code).addValidator({
  isValid: (value) => value.startsWith('PRD-'),
  message: 'Code must start with PRD-',
  errorCode: 'InvalidCode',
});
```

### MediatR Integration

Use with `@dotpress/mediatr` as a pipeline behavior:

```typescript
import { ValidationBehavior, ValidatorRegistry } from '@dotpress/mediatr';

const registry = new ValidatorRegistry();
registry.register(CreateUserCommand, CreateUserValidator);

handlerRegistry.registerPipelineBehaviorInstance(new ValidationBehavior(registry));
```

## License

MIT
