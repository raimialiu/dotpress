import { describe, it, expect } from 'vitest';
import {
  AbstractValidator,
  ValidationException,
  ValidatorRegistry,
} from '@dotpress/validation';
import { ValidationBehavior } from '../behaviors/validation.behavior.js';
import { Command } from '../interfaces/command.interface.js';
import { HandlerRegistry } from '../mediator/handler-registry.js';
import { Mediator } from '../mediator/mediator.js';
import type { ICommandHandler } from '../interfaces/request-handler.interface.js';

// --- Test Commands ---

class CreateUserCommand extends Command<string> {
  constructor(
    public readonly name: string,
    public readonly email: string,
    public readonly age: number,
    public readonly isBusinessCustomer: boolean = false,
    public readonly companyName: string = '',
  ) {
    super();
  }
}

// --- Test Validators ---

class CreateUserValidator extends AbstractValidator<CreateUserCommand> {
  constructor() {
    super();
    this.ruleFor((x) => x.name).notEmpty().minLength(2).maxLength(100);
    this.ruleFor((x) => x.email).notEmpty().emailAddress();
    this.ruleFor((x) => x.age).greaterThan(0).lessThan(150);
  }
}

class CreateUserWithSeverityValidator extends AbstractValidator<CreateUserCommand> {
  constructor() {
    super();
    this.ruleFor((x) => x.name).notEmpty();
    this.ruleFor((x) => x.email)
      .emailAddress()
      .withSeverity('warning');
  }
}

// --- Test Handler ---

class CreateUserHandler implements ICommandHandler<CreateUserCommand, string> {
  async handle(command: CreateUserCommand): Promise<string> {
    return `user-${command.name}`;
  }
}

describe('ValidationBehavior (pipeline integration)', () => {
  it('should pass through when no validators registered', async () => {
    const validatorRegistry = new ValidatorRegistry();
    const handlerRegistry = new HandlerRegistry();
    handlerRegistry.registerRequestHandler(CreateUserCommand, CreateUserHandler);
    handlerRegistry.registerPipelineBehaviorInstance(
      new ValidationBehavior(validatorRegistry),
    );

    const mediator = new Mediator(handlerRegistry);
    const result = await mediator.send(new CreateUserCommand('Alice', 'alice@test.com', 25));
    expect(result).toBe('user-Alice');
  });

  it('should throw ValidationException when validation fails', async () => {
    const validatorRegistry = new ValidatorRegistry();
    validatorRegistry.register(CreateUserCommand, CreateUserValidator);

    const handlerRegistry = new HandlerRegistry();
    handlerRegistry.registerRequestHandler(CreateUserCommand, CreateUserHandler);
    handlerRegistry.registerPipelineBehaviorInstance(
      new ValidationBehavior(validatorRegistry),
    );

    const mediator = new Mediator(handlerRegistry);
    await expect(
      mediator.send(new CreateUserCommand('', 'bad', -1)),
    ).rejects.toThrow(ValidationException);
  });

  it('should allow valid requests to reach handler', async () => {
    const validatorRegistry = new ValidatorRegistry();
    validatorRegistry.register(CreateUserCommand, CreateUserValidator);

    const handlerRegistry = new HandlerRegistry();
    handlerRegistry.registerRequestHandler(CreateUserCommand, CreateUserHandler);
    handlerRegistry.registerPipelineBehaviorInstance(
      new ValidationBehavior(validatorRegistry),
    );

    const mediator = new Mediator(handlerRegistry);
    const result = await mediator.send(new CreateUserCommand('Alice', 'alice@test.com', 25));
    expect(result).toBe('user-Alice');
  });

  it('should not throw on warnings by default', async () => {
    const validatorRegistry = new ValidatorRegistry();
    validatorRegistry.register(CreateUserCommand, CreateUserWithSeverityValidator);

    const handlerRegistry = new HandlerRegistry();
    handlerRegistry.registerRequestHandler(CreateUserCommand, CreateUserHandler);
    handlerRegistry.registerPipelineBehaviorInstance(
      new ValidationBehavior(validatorRegistry),
    );

    const mediator = new Mediator(handlerRegistry);
    const result = await mediator.send(new CreateUserCommand('Alice', 'bad', 25));
    expect(result).toBe('user-Alice');
  });

  it('should throw on warnings when throwOnWarnings is true', async () => {
    const validatorRegistry = new ValidatorRegistry();
    validatorRegistry.register(CreateUserCommand, CreateUserWithSeverityValidator);

    const handlerRegistry = new HandlerRegistry();
    handlerRegistry.registerRequestHandler(CreateUserCommand, CreateUserHandler);
    handlerRegistry.registerPipelineBehaviorInstance(
      new ValidationBehavior(validatorRegistry, { throwOnWarnings: true }),
    );

    const mediator = new Mediator(handlerRegistry);
    await expect(
      mediator.send(new CreateUserCommand('Alice', 'bad', 25)),
    ).rejects.toThrow(ValidationException);
  });
});
