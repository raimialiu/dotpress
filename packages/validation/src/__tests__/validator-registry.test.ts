import { describe, it, expect } from 'vitest';
import { ValidatorRegistry } from '../registry/validator-registry.js';
import { AbstractValidator } from '../validators/abstract-validator.js';

class TestCommand {
  constructor(public name: string) {}
}

class TestValidator extends AbstractValidator<TestCommand> {
  constructor() {
    super();
    this.ruleFor(x => x.name).notEmpty();
  }
}

describe('ValidatorRegistry', () => {
  it('should register and retrieve validators', () => {
    const registry = new ValidatorRegistry();
    registry.register(TestCommand, TestValidator);

    const validators = registry.getValidators('TestCommand');
    expect(validators).toHaveLength(1);
  });

  it('should return empty array for unregistered types', () => {
    const registry = new ValidatorRegistry();
    const validators = registry.getValidators('UnknownCommand');
    expect(validators).toHaveLength(0);
  });

  it('should support multiple validators for same type', () => {
    class AnotherValidator extends AbstractValidator<TestCommand> {
      constructor() {
        super();
        this.ruleFor(x => x.name).minLength(3);
      }
    }

    const registry = new ValidatorRegistry();
    registry.register(TestCommand, TestValidator);
    registry.register(TestCommand, AnotherValidator);

    const validators = registry.getValidators('TestCommand');
    expect(validators).toHaveLength(2);
  });
});
