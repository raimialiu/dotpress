/**
 * Example 6: Validation in the MediatR Pipeline
 *
 * Shows how @dotpress/validation integrates with @dotpress/mediatr:
 *  - AbstractValidator defines rules
 *  - ValidatorRegistry registers validators per command type
 *  - ValidationBehavior runs validators before the handler
 *  - Invalid commands are rejected with ValidationException before the handler runs
 */
import 'reflect-metadata';
import {
  DotpressApplication,
  Controller,
  ControllerBase,
  Get,
  Post,
  FromBody,
  FromServices,
} from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';
import {
  mediatr,
  MediatRToken,
  Command,
  Query,
  ValidationBehavior,
  type IMediator,
  type ICommandHandler,
  type IQueryHandler,
} from '@dotpress/mediatr';
import {
  AbstractValidator,
  ValidationException,
  ValidatorRegistry,
} from '@dotpress/validation';

// ─── Domain ──────────────────────────────────────────────────────────

interface User {
  id: string;
  name: string;
  email: string;
  age: number;
  role: 'user' | 'admin';
}

const users: Map<string, User> = new Map();
let nextId = 1;

// ─── Commands & Queries ──────────────────────────────────────────────

class CreateUserCommand extends Command<User> {
  constructor(
    public readonly name: string,
    public readonly email: string,
    public readonly age: number,
    public readonly role: 'user' | 'admin' = 'user',
  ) { super(); }
}

class GetUsersQuery extends Query<User[]> {
  constructor() { super(); }
}

// ─── Validators ──────────────────────────────────────────────────────

class CreateUserValidator extends AbstractValidator<CreateUserCommand> {
  constructor() {
    super();
    this.ruleFor((x) => x.name)
      .notEmpty()
      .minLength(2)
      .maxLength(50);

    this.ruleFor((x) => x.email)
      .notEmpty()
      .emailAddress();

    this.ruleFor((x) => x.age)
      .greaterThanOrEqualTo(13)
      .withMessage('Must be at least 13 years old')
      .lessThan(150);

    this.ruleFor((x) => x.role)
      .isInEnum({ user: 'user', admin: 'admin' });

    // Custom: no duplicate emails
    this.ruleFor((x) => x.email)
      .must(
        (email) => !Array.from(users.values()).some((u) => u.email === email),
        'Email is already registered',
      )
      .withErrorCode('User.DuplicateEmail');
  }
}

// ─── Handlers ────────────────────────────────────────────────────────

class CreateUserHandler implements ICommandHandler<CreateUserCommand, User> {
  async handle(cmd: CreateUserCommand): Promise<User> {
    const user: User = {
      id: String(nextId++),
      name: cmd.name,
      email: cmd.email,
      age: cmd.age,
      role: cmd.role,
    };
    users.set(user.id, user);
    return user;
  }
}

class GetUsersHandler implements IQueryHandler<GetUsersQuery, User[]> {
  async handle(): Promise<User[]> {
    return Array.from(users.values());
  }
}

// ─── Controller ──────────────────────────────────────────────────────

@Controller('/api/users')
class UserController extends ControllerBase {
  @Get()
  async getAll(@FromServices(MediatRToken) mediator: IMediator) {
    return this.Ok(await mediator.send(new GetUsersQuery()));
  }

  @Post()
  async create(
    @FromBody() body: { name: string; email: string; age: number; role?: 'user' | 'admin' },
    @FromServices(MediatRToken) mediator: IMediator,
  ) {
    try {
      const user = await mediator.send(
        new CreateUserCommand(body.name, body.email, body.age, body.role),
      );
      return this.Created(user, `/api/users/${user.id}`);
    } catch (error) {
      // ValidationBehavior throws ValidationException for invalid input
      if (error instanceof ValidationException) {
        return this.UnprocessableEntity(
          error.failures.map((f) => ({
            code: f.errorCode || 'Validation',
            message: `${f.propertyName}: ${f.errorMessage}`,
          })),
        );
      }
      throw error;
    }
  }
}

// ─── Bootstrap ───────────────────────────────────────────────────────

async function main() {
  // Set up validation registry
  const validatorRegistry = new ValidatorRegistry();
  validatorRegistry.register(CreateUserCommand, CreateUserValidator);

  const builder = DotpressApplication.createBuilder();
  builder.useHttpAdapter(expressAdapter());

  builder.use(mediatr({
    handlers: [
      { requestType: CreateUserCommand, handlerType: CreateUserHandler },
      { requestType: GetUsersQuery, handlerType: GetUsersHandler },
    ],
    behaviors: { logging: true },
  }));

  const app = await builder.build();

  // Force the mediator singleton to initialize (triggers setServiceProvider),
  // then register the validation behavior on the handler registry.
  const _mediator = app.services.getService<IMediator>(MediatRToken);
  const handlerRegistry = app.services.getService<any>('HandlerRegistry');
  handlerRegistry.registerPipelineBehaviorInstance(
    new ValidationBehavior(validatorRegistry),
  );

  app.mapControllers();

  await app.run(3006);
  console.log(`
    Example 6: Validation in the MediatR Pipeline
    ================================================
    Endpoints:
      GET  http://localhost:3006/api/users
      POST http://localhost:3006/api/users

    Try these POST bodies:
      Valid:   { "name": "Alice", "email": "alice@test.com", "age": 25 }
      Invalid: { "name": "", "email": "bad", "age": 5 }
      Dup:     POST same email twice → "Email is already registered"

    Press Ctrl+C to stop.
  `);
}

main();
