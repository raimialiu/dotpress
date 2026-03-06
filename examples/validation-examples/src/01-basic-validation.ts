/**
 * Example 1: Basic Validation
 *
 * Shows the simplest usage — create a validator class, define rules
 * in the constructor, call validate().
 */
import { AbstractValidator } from '@dotpress/validation';
import { printHeader, printFailures, printSection } from './helpers.js';

// 1. Define your data shape
interface CreateUserRequest {
  name: string;
  email: string;
  age: number;
}

// 2. Create a validator by extending AbstractValidator
class CreateUserValidator extends AbstractValidator<CreateUserRequest> {
  constructor() {
    super();
    this.ruleFor((x) => x.name).notEmpty().minLength(2).maxLength(50);
    this.ruleFor((x) => x.email).notEmpty().emailAddress();
    this.ruleFor((x) => x.age).greaterThan(0).lessThan(150);
  }
}

// 3. Use it
async function main() {
  printHeader('Example 1: Basic Validation');
  const validator = new CreateUserValidator();

  printSection('Valid input');
  printFailures(await validator.validate({ name: 'Alice', email: 'alice@example.com', age: 30 }));

  printSection('Empty name + invalid email');
  printFailures(await validator.validate({ name: '', email: 'not-an-email', age: 30 }));

  printSection('Name too short + age out of range');
  printFailures(await validator.validate({ name: 'A', email: 'a@b.com', age: -5 }));

  printSection('Multiple errors at once');
  printFailures(await validator.validate({ name: '', email: '', age: 0 }));
}

main();
