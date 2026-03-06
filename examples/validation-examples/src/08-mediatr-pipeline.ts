/**
 * Example 8: MediatR Pipeline Integration
 *
 * Shows how @dotpress/validation plugs into @dotpress/mediatr's
 * pipeline via ValidationBehavior — the bridge between the two packages.
 */
import {
  AbstractValidator,
  ValidationException,
  ValidatorRegistry,
} from '@dotpress/validation';
import {
  Command,
  Mediator,
  HandlerRegistry,
  ValidationBehavior,
  type ICommandHandler,
} from '@dotpress/mediatr';
import { printHeader, printSection } from './helpers.js';

// ─── Commands ────────────────────────────────────────────────────────

class CreateProductCommand extends Command<string> {
  constructor(
    public readonly name: string,
    public readonly price: number,
    public readonly sku: string,
  ) {
    super();
  }
}

class UpdatePriceCommand extends Command<void> {
  constructor(
    public readonly productId: string,
    public readonly newPrice: number,
  ) {
    super();
  }
}

// ─── Validators ──────────────────────────────────────────────────────

class CreateProductValidator extends AbstractValidator<CreateProductCommand> {
  constructor() {
    super();
    this.ruleFor((x) => x.name).notEmpty().minLength(2).maxLength(100);
    this.ruleFor((x) => x.price).greaterThan(0).lessThanOrEqualTo(99999);
    this.ruleFor((x) => x.sku).notEmpty().matches(/^[A-Z]{2,4}-\d{3,6}$/);
  }
}

class UpdatePriceValidator extends AbstractValidator<UpdatePriceCommand> {
  constructor() {
    super();
    this.ruleFor((x) => x.productId).notEmpty();
    this.ruleFor((x) => x.newPrice).greaterThan(0);
  }
}

// ─── Handlers ────────────────────────────────────────────────────────

class CreateProductHandler implements ICommandHandler<CreateProductCommand, string> {
  async handle(command: CreateProductCommand): Promise<string> {
    const id = `prod-${Date.now()}`;
    console.log(`    [Handler] Created product "${command.name}" (${command.sku}) → ${id}`);
    return id;
  }
}

class UpdatePriceHandler implements ICommandHandler<UpdatePriceCommand, void> {
  async handle(command: UpdatePriceCommand): Promise<void> {
    console.log(`    [Handler] Updated ${command.productId} price to $${command.newPrice}`);
  }
}

// ─── Setup ───────────────────────────────────────────────────────────

function buildMediator() {
  // 1. Register validators
  const validatorRegistry = new ValidatorRegistry();
  validatorRegistry.register(CreateProductCommand, CreateProductValidator);
  validatorRegistry.register(UpdatePriceCommand, UpdatePriceValidator);

  // 2. Register handlers + pipeline behavior
  const handlerRegistry = new HandlerRegistry();
  handlerRegistry.registerRequestHandler(CreateProductCommand, CreateProductHandler);
  handlerRegistry.registerRequestHandler(UpdatePriceCommand, UpdatePriceHandler);

  // ValidationBehavior sits in the pipeline — it runs validators
  // before the request reaches the handler
  handlerRegistry.registerPipelineBehaviorInstance(
    new ValidationBehavior(validatorRegistry),
  );

  return new Mediator(handlerRegistry);
}

async function main() {
  printHeader('Example 8: MediatR Pipeline Integration');

  const mediator = buildMediator();

  // --- Valid commands go through the pipeline ---
  printSection('Valid CreateProductCommand');
  try {
    const id = await mediator.send(new CreateProductCommand('Widget Pro', 29.99, 'WDG-001'));
    console.log(`    Result: ${id}`);
  } catch (ex) {
    console.log(`    Error: ${ex}`);
  }

  printSection('Valid UpdatePriceCommand');
  try {
    await mediator.send(new UpdatePriceCommand('prod-123', 39.99));
    console.log('    Result: success');
  } catch (ex) {
    console.log(`    Error: ${ex}`);
  }

  // --- Invalid commands get caught by the pipeline ---
  printSection('Invalid CreateProductCommand (blocked by pipeline)');
  try {
    await mediator.send(new CreateProductCommand('', -5, 'bad'));
  } catch (ex) {
    if (ex instanceof ValidationException) {
      console.log('    Caught ValidationException in pipeline:');
      const response = ex.toResponse();
      console.log(`    ${JSON.stringify(response, null, 2).replace(/\n/g, '\n    ')}`);
    }
  }

  printSection('Invalid UpdatePriceCommand (blocked by pipeline)');
  try {
    await mediator.send(new UpdatePriceCommand('', 0));
  } catch (ex) {
    if (ex instanceof ValidationException) {
      console.log('    Caught ValidationException:');
      for (const f of ex.failures) {
        console.log(`      ${f.propertyName}: ${f.errorMessage}`);
      }
    }
  }

  // --- Show that the handler is never called for invalid requests ---
  printSection('Handler is never reached for invalid input');
  try {
    await mediator.send(new CreateProductCommand('A', 0, ''));
  } catch (ex) {
    if (ex instanceof ValidationException) {
      console.log(`    Blocked: ${ex.failures.length} validation error(s) — handler was not called`);
    }
  }
}

main();
