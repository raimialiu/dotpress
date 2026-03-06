# Dotpress Framework — Usage Guide

**Version:** 0.1.0
**Organization:** 2529labs
**Last Updated:** March 2026

---

## Table of Contents

1. [Getting Started](#1-getting-started)
2. [Creating Your First Application](#2-creating-your-first-application)
3. [Dependency Injection](#3-dependency-injection)
4. [Controllers & Routing](#4-controllers--routing)
5. [Parameter Binding](#5-parameter-binding)
6. [Middleware](#6-middleware)
7. [Action Filters](#7-action-filters)
8. [Error Handling](#8-error-handling)
9. [Configuration](#9-configuration)
10. [Using the ORM](#10-using-the-orm)
11. [CQRS with MediaTR](#11-cqrs-with-mediatr)
12. [Authentication & Authorization](#12-authentication--authorization)
13. [WebSockets](#13-websockets)
14. [Background Jobs](#14-background-jobs)
15. [Event Sourcing](#15-event-sourcing)
16. [OpenAPI / Swagger](#16-openapi--swagger)
17. [Testing](#17-testing)
18. [Using Plugins](#18-using-plugins)
19. [CLI Scaffolding](#19-cli-scaffolding)

---

## 1. Getting Started

### Prerequisites

- **Node.js** 18+ (ES2022 support required)
- **pnpm** 9.15+ (recommended) or npm/yarn
- **TypeScript** 5.7+

### Installation

```bash
# Core framework
pnpm add @dotpress/core

# Choose an HTTP adapter (pick one)
pnpm add @dotpress/adapter-express express
pnpm add @dotpress/adapter-fastify fastify
pnpm add @dotpress/adapter-node

# Optional packages (install as needed)
pnpm add @dotpress/orm typeorm
pnpm add @dotpress/mediatr
pnpm add @dotpress/auth
pnpm add @dotpress/jobs
pnpm add @dotpress/swagger
pnpm add @dotpress/websockets
pnpm add @dotpress/event-sourcing
pnpm add @dotpress/testing --save-dev
```

### TypeScript Configuration

Ensure your `tsconfig.json` includes:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "esModuleInterop": true
  }
}
```

---

## 2. Creating Your First Application

### Minimal Example

```typescript
import 'reflect-metadata';
import { DotpressApplication } from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';

const builder = DotpressApplication.createBuilder();

// Use Express as the HTTP server
builder.useHttpAdapter(expressAdapter());

const app = builder.build();

// Register a simple route
app.mapGet('/hello', (ctx) => {
  ctx.response.json({ message: 'Hello from Dotpress!' });
});

await app.start(3000);
console.log('Server running on http://localhost:3000');
```

### With Controllers

```typescript
import 'reflect-metadata';
import { DotpressApplication, Controller, ControllerBase, Get, Post, FromBody, FromRoute } from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';

@Controller('/api/greetings')
class GreetingController extends ControllerBase {
  @Get()
  getAll() {
    return this.Ok([
      { id: 1, message: 'Hello' },
      { id: 2, message: 'Hi there' },
    ]);
  }

  @Get(':id')
  getById(@FromRoute('id') id: string) {
    return this.Ok({ id, message: 'Hello' });
  }

  @Post()
  create(@FromBody() body: { message: string }) {
    return this.Created({ id: 3, ...body });
  }
}

const builder = DotpressApplication.createBuilder();
builder.useHttpAdapter(expressAdapter());

const app = builder.build();
app.mapControllers();

await app.start(3000);
```

---

## 3. Dependency Injection

### Registering Services

```typescript
import { InjectionToken } from '@dotpress/core';

// Define a token for type-safe resolution
const IUserService = new InjectionToken<IUserService>('IUserService');

interface IUserService {
  findById(id: string): Promise<User>;
}

class UserService implements IUserService {
  async findById(id: string): Promise<User> {
    // Implementation
  }
}

// Register on the builder
const builder = DotpressApplication.createBuilder();

// Singleton — one instance for the entire app
builder.services.addSingleton(IUserService, UserService);

// Scoped — one instance per HTTP request
builder.services.addScoped(IUserService, UserService);

// Transient — new instance every time
builder.services.addTransient(IUserService, UserService);
```

### Using @Injectable Decorator

```typescript
import { Injectable } from '@dotpress/core';

@Injectable()
class EmailService {
  send(to: string, subject: string, body: string) {
    // Auto-registered in the DI container
  }
}
```

### Injecting Services in Controllers

```typescript
@Controller('/api/users')
class UserController extends ControllerBase {
  constructor(private readonly userService: UserService) {
    super();
    // Constructor injection — resolved automatically
  }

  @Get(':id')
  async getUser(@FromRoute('id') id: string) {
    const user = await this.userService.findById(id);
    return this.Ok(user);
  }
}
```

### Injecting via @FromServices

```typescript
@Controller('/api/orders')
class OrderController extends ControllerBase {
  @Post()
  async create(
    @FromBody() dto: CreateOrderDto,
    @FromServices(IOrderService) orderService: IOrderService
  ) {
    const order = await orderService.create(dto);
    return this.Created(order);
  }
}
```

---

## 4. Controllers & Routing

### Defining Controllers

```typescript
@Controller('/api/products')
class ProductController extends ControllerBase {
  @Get()
  list() { /* GET /api/products */ }

  @Get(':id')
  getById() { /* GET /api/products/:id */ }

  @Post()
  create() { /* POST /api/products */ }

  @Put(':id')
  update() { /* PUT /api/products/:id */ }

  @Patch(':id')
  patch() { /* PATCH /api/products/:id */ }

  @Delete(':id')
  remove() { /* DELETE /api/products/:id */ }
}
```

### Manual Route Registration

```typescript
const app = builder.build();

app.mapGet('/health', (ctx) => {
  ctx.response.json({ status: 'ok' });
});

app.mapPost('/webhooks/stripe', (ctx) => {
  // Handle webhook
});
```

### Action Results

Controllers can return typed action results for clean, consistent responses. All action results wrap responses in a **standard envelope format**:

- **Success:** `{ success: true, data: ... }`
- **Error:** `{ success: false, error: 'ErrorType', message: '...' }`

```typescript
import { OkResult, CreatedResult, NotFoundResult, BadRequestResult } from '@dotpress/core';

@Controller('/api/users')
class UserController extends ControllerBase {
  @Get(':id')
  async getById(@FromRoute('id') id: string) {
    const user = await this.userService.findById(id);
    if (!user) {
      return this.NotFound('User not found');
      // → 404 { success: false, error: 'NotFound', message: 'User not found' }
    }
    return this.Ok(user);
    // → 200 { success: true, data: { id: '1', name: 'John' } }
  }

  @Post()
  async create(@FromBody() dto: CreateUserDto) {
    const result = await this.userService.create(dto);
    return result.match(
      (user) => new CreatedResult(user, `/api/users/${user.id}`),
      // → 201 { success: true, data: { ... } } + Location header
      (errors) => new BadRequestResult([
        { code: 'User.InvalidEmail', message: 'Email is invalid' },
      ])
      // → 400 { success: false, errors: [{ code: '...', message: '...' }] }
    );
  }
}
```

#### Response Envelope Reference

| Result Class | Status | Response Body |
|---|---|---|
| `OkResult(data)` | 200 | `{ success: true, data }` |
| `OkResult()` | 200 | `{ success: true }` |
| `CreatedResult(data, location)` | 201 | `{ success: true, data }` + Location header |
| `NoContentResult()` | 204 | *(empty body)* |
| `BadRequestResult(message)` | 400 | `{ success: false, error: 'BadRequest', message }` |
| `BadRequestResult([{code, message}])` | 400 | `{ success: false, errors: [{code, message}] }` |
| `UnauthorizedResult(message?)` | 401 | `{ success: false, error: 'Unauthorized', message }` |
| `ForbiddenResult(message?)` | 403 | `{ success: false, error: 'Forbidden', message }` |
| `NotFoundResult(message?)` | 404 | `{ success: false, error: 'NotFound', message }` |
| `ConflictResult(message?)` | 409 | `{ success: false, error: 'Conflict', message }` |
| `UnprocessableEntityResult(errors?)` | 422 | `{ success: false, error: 'UnprocessableEntity', errors }` |
| `InternalServerErrorResult(message?)` | 500 | `{ success: false, error: 'InternalServerError', message }` |

---

## 5. Parameter Binding

Dotpress automatically binds HTTP request data to controller method parameters using decorators:

```typescript
@Controller('/api/items')
class ItemController extends ControllerBase {
  @Get(':id')
  async getItem(
    @FromRoute('id') id: string,             // URL parameter
    @FromQuery('include') include?: string,   // Query string: ?include=details
    @FromHeader('x-api-key') apiKey: string,  // HTTP header
  ) {
    // id comes from /api/items/:id
    // include comes from ?include=...
    // apiKey comes from X-Api-Key header
  }

  @Post()
  async createItem(
    @FromBody() body: CreateItemDto,          // JSON request body
  ) {
    // body is the parsed JSON payload
  }
}
```

---

## 6. Middleware

### Global Middleware

```typescript
const builder = DotpressApplication.createBuilder();

// Add middleware to the pipeline
builder.use(async (ctx, next) => {
  console.log(`${ctx.request.method} ${ctx.request.url}`);
  const start = Date.now();
  await next();
  console.log(`Completed in ${Date.now() - start}ms`);
});

// Short-circuit middleware
builder.use(async (ctx, next) => {
  if (!ctx.request.headers['x-api-key']) {
    ctx.response.status(401).json({ error: 'API key required' });
    return; // Do not call next() — short circuits the pipeline
  }
  await next();
});
```

---

## 7. Action Filters

Filters run before and after controller actions, providing a way to apply cross-cutting concerns:

### Built-in Filters

```typescript
import { UseFilter, ValidateModelFilter, LoggingFilter } from '@dotpress/core';

// Apply at the controller level (applies to all actions)
@Controller('/api/orders')
@UseFilter(LoggingFilter)
class OrderController extends ControllerBase {

  // Apply at the action level
  @Post()
  @UseFilter(ValidateModelFilter)
  async create(@FromBody() dto: CreateOrderDto) {
    // ValidateModelFilter runs before this method
    // LoggingFilter runs before and after
  }

  // Skip a filter for a specific action
  @Get()
  @SkipFilter(LoggingFilter)
  list() {
    // LoggingFilter is skipped for this action
  }
}
```

### Custom Filters

```typescript
import { IActionFilter } from '@dotpress/core';

class TimingFilter implements IActionFilter {
  async onActionExecuting(context) {
    context.httpContext.state.startTime = Date.now();
  }

  async onActionExecuted(context) {
    const elapsed = Date.now() - context.httpContext.state.startTime;
    console.log(`Action completed in ${elapsed}ms`);
  }
}
```

---

## 8. Error Handling

### Using ErrorOr<T>

```typescript
import { ErrorOr, AppError } from '@dotpress/core';

class UserService {
  async createUser(email: string): Promise<ErrorOr<User>> {
    const existing = await this.repo.findByEmail(email);
    if (existing) {
      return ErrorOr.failure(
        AppError.conflict('User.DuplicateEmail', 'A user with this email already exists')
      );
    }

    const user = new User(email);
    await this.repo.save(user);
    return ErrorOr.success(user);
  }
}
```

### Handling ErrorOr in Controllers

The `ControllerBase` provides built-in helpers for converting `ErrorOr<T>` results to action results:

```typescript
@Controller('/api/users')
class UserController extends ControllerBase {
  @Post()
  async create(@FromBody() dto: { email: string }) {
    const result = await this.userService.createUser(dto.email);

    // Automatic mapping — ErrorOr success → OkResult, errors → mapped by error type
    return this.FromErrorOr(result);

    // Or with Created:
    // return this.CreatedFromErrorOr(result, `/api/users/${result.value?.id}`);
  }
}
```

### ControllerBase Helpers

The `ControllerBase` provides several helpers for common patterns:

```typescript
class MyController extends ControllerBase {
  @Post()
  async create(@FromBody() dto: CreateDto) {
    // ValidationProblem — convert multiple AppErrors to a validation error response
    const errors = validate(dto);
    if (errors.length > 0) {
      return this.ValidationProblem(errors);
      // → 400 { success: false, errors: [{ code: '...', message: '...' }] }
    }

    // HandleException — catch any error and return InternalServerError
    try {
      const result = await this.service.create(dto);
      return this.Ok(result);
    } catch (error) {
      return this.HandleException(error);
      // → 500 { success: false, error: 'InternalServerError', message: '...' }
    }
  }

  @Get(':id')
  async getById(@FromRoute('id') id: string) {
    const result = await this.service.findById(id);

    // executeResult — manually execute an action result against the response
    const actionResult = this.Ok(result);
    this.executeResult(actionResult);
  }
}
```

### AppError Types

```typescript
AppError.validation('Code', 'Description')   // Validation errors
AppError.notFound('Code', 'Description')      // Resource not found
AppError.conflict('Code', 'Description')      // Duplicate/conflict
AppError.unauthorized('Code', 'Description')  // Authentication required
AppError.forbidden('Code', 'Description')     // Forbidden
AppError.failure('Code', 'Description')       // General failure
```

---

## 9. Configuration

### Loading Configuration

```typescript
const builder = DotpressApplication.createBuilder();

// Load from JSON file
builder.configuration
  .addJsonFile('appsettings.json')
  .addJsonFile(`appsettings.${process.env.NODE_ENV}.json`)
  .addEnvironmentVariables()        // All env vars
  .addEnvironmentVariables('APP_')  // Only APP_* prefixed vars
  .addInMemory({                    // Programmatic overrides
    'app.name': 'MyApp',
    'app.port': 3000,
  });
```

### Reading Configuration Values

```typescript
// In a service or controller
class MyService {
  constructor(private config: IConfiguration) {}

  connect() {
    const connectionString = this.config.get('database.connectionString');
    const port = this.config.get<number>('app.port');
  }
}
```

### Configuration File Example

```json
// appsettings.json
{
  "app": {
    "name": "MyDotpressApp",
    "port": 3000
  },
  "database": {
    "connectionString": "${DATABASE_URL}",
    "logging": false
  },
  "jwt": {
    "secret": "${JWT_SECRET}",
    "expiresIn": "1h"
  }
}
```

---

## 10. Using the ORM

### Defining Entities

```typescript
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity()
class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column('decimal')
  price: number;

  @Column({ default: true })
  active: boolean;
}
```

### Creating a DbContext

```typescript
import { DbContext, DbSet } from '@dotpress/orm';

class AppDbContext extends DbContext {
  products = new DbSet<Product>(this, Product);
  orders = new DbSet<Order>(this, Order);

  protected onModelCreating(modelBuilder: ModelBuilder) {
    modelBuilder
      .entity(Product)
      .property(p => p.name)
      .isRequired()
      .hasMaxLength(200);

    modelBuilder
      .entity(Product)
      .property(p => p.price)
      .isRequired();
  }
}
```

### CRUD Operations

```typescript
class ProductService {
  constructor(private db: AppDbContext) {}

  async getAll(): Promise<Product[]> {
    return this.db.products.toList();
  }

  async getById(id: number): Promise<Product | null> {
    return this.db.products.find(id);
  }

  async create(name: string, price: number): Promise<Product> {
    const product = new Product();
    product.name = name;
    product.price = price;

    this.db.products.add(product);
    await this.db.saveChanges();

    return product;
  }

  async update(id: number, name: string): Promise<void> {
    const product = await this.db.products.find(id);
    product.name = name;

    this.db.products.update(product);
    await this.db.saveChanges();
  }

  async delete(id: number): Promise<void> {
    const product = await this.db.products.find(id);
    this.db.products.remove(product);
    await this.db.saveChanges();
  }
}
```

### ORM Plugin Configuration

#### Basic Setup

```typescript
import { orm } from '@dotpress/orm';

const builder = DotpressApplication.createBuilder();
builder.use(orm({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  database: 'mydb',
  username: 'user',
  password: 'pass',
  configurations: [new UserConfiguration(), new OrderConfiguration()],
}));
```

#### Auto-Loading Entity Configurations from a Directory

Instead of manually listing configurations, you can auto-scan a directory for `IEntityTypeConfiguration` classes:

```typescript
import { OrmPlugin } from '@dotpress/orm';

// Use the async factory to scan a directory
const ormPlugin = await OrmPlugin.create({
  type: 'postgres',
  host: 'localhost',
  database: 'mydb',
  configurationDir: './src/infrastructure/data/configurations',
  configurationDirOptions: {
    recursive: true,                    // Scan subdirectories
    filePattern: /\.(configuration|config)\.(ts|js)$/i,  // Default pattern
    exclude: ['index'],                 // Exclude files
  },
});

builder.use(ormPlugin);
```

Configuration files should export classes implementing `IEntityTypeConfiguration<T>`:

```typescript
// src/infrastructure/data/configurations/user.configuration.ts
import { IEntityTypeConfiguration, EntityTypeBuilder } from '@dotpress/orm';

export class UserConfiguration implements IEntityTypeConfiguration<User> {
  objectClass() { return User; }

  configure(builder: EntityTypeBuilder<User>): void {
    builder.toTable('users');
    builder.hasKey('Id');
    builder.property('Email').hasColumnType('varchar').hasMaxLength(255).isRequired();
    builder.property('Name').hasColumnType('varchar').hasMaxLength(100);
  }
}
```

#### Auto-Registering DbContext in DI

The ORM plugin can automatically register your `DbContext` subclass in the DI container:

```typescript
builder.use(orm({
  type: 'postgres',
  database: 'mydb',
  configurations: [new UserConfiguration()],
  dbContext: AppDbContext,            // Your DbContext subclass
  dbContextToken: 'AppDbContext',    // DI token (default: 'DbContext')
  dbContextLifetime: 'scoped',      // 'scoped' or 'transient' (default: 'transient')
}));

// Then inject it in controllers or services:
@Controller('/api/users')
class UserController extends ControllerBase {
  constructor(@Inject('AppDbContext') private db: AppDbContext) {
    super();
  }
}
```

### Transactions

```typescript
async transferInventory(fromId: number, toId: number, qty: number) {
  await this.db.beginTransaction();
  try {
    const from = await this.db.products.find(fromId);
    const to = await this.db.products.find(toId);

    from.quantity -= qty;
    to.quantity += qty;

    this.db.products.update(from);
    this.db.products.update(to);

    await this.db.saveChanges();
    await this.db.commit();
  } catch (err) {
    await this.db.rollback();
    throw err;
  }
}
```

---

## 11. CQRS with MediaTR

### Defining Commands

```typescript
import { Command, ICommandHandler } from '@dotpress/mediatr';

// Command definition
class CreateOrderCommand extends Command<OrderResult> {
  constructor(
    public readonly customerId: string,
    public readonly items: OrderItem[],
  ) {
    super();
  }
}

// Command handler
class CreateOrderHandler implements ICommandHandler<CreateOrderCommand, OrderResult> {
  constructor(private orderService: OrderService) {}

  async handle(command: CreateOrderCommand): Promise<OrderResult> {
    return this.orderService.create(command.customerId, command.items);
  }
}
```

### Defining Queries

```typescript
import { Query, IQueryHandler } from '@dotpress/mediatr';

class GetOrderQuery extends Query<Order> {
  constructor(public readonly orderId: string) {
    super();
  }
}

class GetOrderHandler implements IQueryHandler<GetOrderQuery, Order> {
  async handle(query: GetOrderQuery): Promise<Order> {
    return this.orderRepo.findById(query.orderId);
  }
}
```

### Sending Commands & Queries

```typescript
@Controller('/api/orders')
class OrderController extends ControllerBase {
  constructor(private mediator: Mediator) { super(); }

  @Post()
  async create(@FromBody() dto: CreateOrderDto) {
    const command = new CreateOrderCommand(dto.customerId, dto.items);
    const result = await this.mediator.send(command);
    return this.Created(result, `/api/orders/${result.id}`);
  }

  @Get(':id')
  async getById(@FromRoute('id') id: string) {
    const query = new GetOrderQuery(id);
    const order = await this.mediator.send(query);
    return this.Ok(order);
  }
}
```

### Notifications (Events)

```typescript
import { Notification, INotificationHandler } from '@dotpress/mediatr';

class OrderCreatedNotification extends Notification {
  constructor(public readonly orderId: string) {
    super();
  }
}

class SendOrderEmailHandler implements INotificationHandler<OrderCreatedNotification> {
  async handle(notification: OrderCreatedNotification) {
    // Send confirmation email
  }
}

class UpdateInventoryHandler implements INotificationHandler<OrderCreatedNotification> {
  async handle(notification: OrderCreatedNotification) {
    // Reduce inventory
  }
}

// Publish to all handlers
await mediator.publish(new OrderCreatedNotification(order.id));
```

### Pipeline Behaviors

```typescript
import { IPipelineBehavior } from '@dotpress/mediatr';

class LoggingBehavior implements IPipelineBehavior {
  async handle(request, next) {
    console.log(`Handling ${request.constructor.name}`);
    const result = await next();
    console.log(`Handled ${request.constructor.name}`);
    return result;
  }
}

class PerformanceBehavior implements IPipelineBehavior {
  async handle(request, next) {
    const start = Date.now();
    const result = await next();
    const elapsed = Date.now() - start;
    if (elapsed > 500) {
      console.warn(`Slow handler: ${request.constructor.name} took ${elapsed}ms`);
    }
    return result;
  }
}
```

### Fluent Validation

Dotpress includes a FluentValidation-style system for validating commands and queries in the MediatR pipeline:

#### Defining Validators

```typescript
import { AbstractValidator, Command } from '@dotpress/mediatr';

class CreateUserCommand extends Command<User> {
  constructor(
    public readonly name: string,
    public readonly email: string,
    public readonly age: number,
  ) { super(); }
}

class CreateUserValidator extends AbstractValidator<CreateUserCommand> {
  constructor() {
    super();
    this.ruleFor(x => x.name).notEmpty().minLength(2).maxLength(100);
    this.ruleFor(x => x.email).notEmpty().emailAddress();
    this.ruleFor(x => x.age).greaterThan(0).lessThan(150);
  }
}
```

#### Available Validation Rules

| Rule | Description |
|---|---|
| `.notEmpty()` | Must not be empty, null, or undefined |
| `.notNull()` | Must not be null or undefined |
| `.minLength(n)` | Minimum string length |
| `.maxLength(n)` | Maximum string length |
| `.emailAddress()` | Valid email format |
| `.matches(regex)` | Matches a regex pattern |
| `.greaterThan(n)` | Numeric value greater than n |
| `.lessThan(n)` | Numeric value less than n |
| `.isInEnum(enumType)` | Value exists in the given enum |
| `.must(predicate, msg)` | Custom validation logic |

#### Chaining Modifiers

```typescript
this.ruleFor(x => x.email)
  .notEmpty()
  .emailAddress()
  .withMessage('Please provide a valid email')  // Custom message
  .withErrorCode('User.InvalidEmail')            // Custom error code
  .withSeverity('error');                        // 'error' | 'warning' | 'info'
```

#### Conditional Validation

```typescript
class CreateUserValidator extends AbstractValidator<CreateUserCommand> {
  constructor() {
    super();
    this.ruleFor(x => x.name).notEmpty();

    // Condition on individual rule
    this.ruleFor(x => x.companyName)
      .notEmpty()
      .when(x => x.isBusinessCustomer);

    // Condition on a group of rules
    this.When(x => x.isBusinessCustomer, () => {
      this.ruleFor(x => x.companyName).notEmpty();
      this.ruleFor(x => x.taxId).notEmpty();
    });

    // Opposite — run rules when condition is false
    this.Unless(x => x.isGuest, () => {
      this.ruleFor(x => x.email).notEmpty().emailAddress();
    });
  }
}
```

#### Registering Validators in the Pipeline

```typescript
import { ValidatorRegistry, ValidationBehavior } from '@dotpress/mediatr';

const validatorRegistry = new ValidatorRegistry();
validatorRegistry.register(CreateUserCommand, CreateUserValidator);

// Add to MediatR pipeline
const handlerRegistry = new HandlerRegistry();
handlerRegistry.registerPipelineBehaviorInstance(
  new ValidationBehavior(validatorRegistry)
);
```

When validation fails, a `ValidationException` is thrown with detailed failure information:

```typescript
import { ValidationException } from '@dotpress/mediatr';

try {
  await mediator.send(command);
} catch (error) {
  if (error instanceof ValidationException) {
    const byProperty = error.getErrorsByProperty();
    // { email: ['Email is required', 'Email is invalid'], name: ['Name is required'] }

    const response = error.toResponse();
    // { message: 'Validation failed', errors: { ... } }
  }
}
```

#### Handling Validation Errors in Controllers

```typescript
@Controller('/api/users')
class UserController extends ControllerBase {
  constructor(private mediator: Mediator) { super(); }

  @Post()
  async create(@FromBody() dto: CreateUserDto) {
    try {
      const result = await this.mediator.send(new CreateUserCommand(dto.name, dto.email, dto.age));
      return this.Created(result);
    } catch (error) {
      if (error instanceof ValidationException) {
        return this.BadRequest(
          error.failures.map(f => ({ code: f.errorCode || f.propertyName, message: f.errorMessage }))
        );
      }
      return this.HandleException(error);
    }
  }
}
```

---

## 12. Authentication & Authorization

### Setting Up Auth

```typescript
import { AuthPlugin } from '@dotpress/auth';

const builder = DotpressApplication.createBuilder();
builder.usePlugin(new AuthPlugin({
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: '1h',
  }
}));
```

### Protecting Routes

```typescript
import { Authorize, AllowAnonymous, RequirePermission } from '@dotpress/auth';

@Controller('/api/admin')
@Authorize()  // All actions require authentication
class AdminController extends ControllerBase {
  @Get('dashboard')
  getDashboard() {
    const user = this.HttpContext.user; // ClaimsPrincipal
    return this.Ok({ welcome: user.identity.name });
  }

  @Get('public-stats')
  @AllowAnonymous()  // Override — no auth needed
  getPublicStats() {
    return this.Ok({ users: 1000 });
  }

  @Delete('users/:id')
  @RequirePermission('admin:delete-users')
  deleteUser(@FromRoute('id') id: string) {
    // Only users with 'admin:delete-users' permission
  }
}
```

### Working with Claims

```typescript
// Inside a controller extending ControllerBase:
@Get('profile')
getProfile() {
  const principal: ClaimsPrincipal = this.HttpContext.user;

  const email = principal.findFirst('email');
  const roles = principal.findAll('role');
  const isAdmin = principal.isInRole('admin');

  return this.Ok({ email, roles, isAdmin });
}
```

---

## 13. WebSockets

### Defining a Gateway

```typescript
import { WebSocketGateway } from '@dotpress/websockets';

class ChatGateway extends WebSocketGateway {
  onConnection(socket, request) {
    console.log('Client connected');
  }

  onMessage(socket, data) {
    // Broadcast to all connected clients
    this.connectionManager.broadcast(data);
  }

  onDisconnect(socket) {
    console.log('Client disconnected');
  }
}
```

### Registering the Gateway

```typescript
import { WebSocketPlugin } from '@dotpress/websockets';

builder.usePlugin(new WebSocketPlugin({
  gateways: [ChatGateway],
}));
```

---

## 14. Background Jobs

### Defining Jobs

```typescript
import { JobRunner } from '@dotpress/jobs';

const runner = new JobRunner();

// One-off job
runner.enqueue('send-welcome-email', {
  userId: '123',
  template: 'welcome',
});

// Recurring job (cron schedule)
runner.schedule('cleanup-expired-sessions', {
  cron: '0 * * * *', // Every hour
  handler: async (payload) => {
    await sessionStore.removeExpired();
  },
});

// With retry policy
runner.enqueue('process-payment', {
  orderId: '456',
}, {
  retries: 3,
  backoff: 'exponential',
});
```

---

## 15. Event Sourcing

### Defining Aggregates

```typescript
import { AggregateRoot, DomainEvent } from '@dotpress/event-sourcing';

class OrderCreated extends DomainEvent {
  constructor(public readonly orderId: string, public readonly total: number) {
    super();
  }
}

class OrderShipped extends DomainEvent {
  constructor(public readonly orderId: string, public readonly trackingNumber: string) {
    super();
  }
}

class OrderAggregate extends AggregateRoot {
  private status: string = 'pending';
  private total: number = 0;

  create(total: number) {
    this.apply(new OrderCreated(this.id, total));
  }

  ship(trackingNumber: string) {
    if (this.status !== 'pending') throw new Error('Cannot ship');
    this.apply(new OrderShipped(this.id, trackingNumber));
  }

  // Event handlers (called during replay)
  onOrderCreated(event: OrderCreated) {
    this.total = event.total;
    this.status = 'pending';
  }

  onOrderShipped(event: OrderShipped) {
    this.status = 'shipped';
  }
}
```

### Persisting and Loading

```typescript
const repo = new AggregateRepository(eventStore, snapshotStore);

// Create and persist
const order = new OrderAggregate('order-1');
order.create(99.99);
await repo.save(order);

// Load from event stream
const loaded = await repo.load(OrderAggregate, 'order-1');
loaded.ship('TRACK-123');
await repo.save(loaded);
```

---

## 16. OpenAPI / Swagger

### Adding Swagger

```typescript
import { SwaggerPlugin } from '@dotpress/swagger';

builder.usePlugin(new SwaggerPlugin({
  title: 'My API',
  version: '1.0.0',
  description: 'My Dotpress API documentation',
  basePath: '/api',
  swaggerUiPath: '/docs', // Swagger UI available at /docs
}));
```

### Programmatic Spec Building

```typescript
import { OpenApiBuilder } from '@dotpress/swagger';

const spec = new OpenApiBuilder()
  .setTitle('My API')
  .setVersion('1.0.0')
  .addPath('/api/users', {
    get: {
      summary: 'List all users',
      responses: {
        200: { description: 'Success' }
      }
    }
  })
  .build();
```

---

## 17. Testing

### Integration Testing with TestServer

```typescript
import { TestServer } from '@dotpress/testing';

describe('UserController', () => {
  let server: TestServer;

  beforeAll(async () => {
    server = await TestServer.create((builder) => {
      builder.useHttpAdapter(expressAdapter());
      // Configure services, plugins, etc.
    });
  });

  afterAll(async () => {
    await server.stop();
  });

  it('should return users', async () => {
    const response = await server.get('/api/users');
    expect(response.status).toBe(200);
    expect(response.body).toBeInstanceOf(Array);
  });

  it('should create a user', async () => {
    const response = await server.post('/api/users', {
      body: { name: 'John', email: 'john@example.com' },
    });
    expect(response.status).toBe(201);
  });
});
```

### Unit Testing with Mock Services

```typescript
import { MockServiceCollection } from '@dotpress/testing';

describe('UserService', () => {
  it('should find user by id', async () => {
    const services = new MockServiceCollection();
    services.addSingleton(IUserRepository, {
      findById: vi.fn().mockResolvedValue({ id: '1', name: 'John' }),
    });

    const provider = services.buildServiceProvider();
    const userService = new UserService(provider.resolve(IUserRepository));

    const user = await userService.findById('1');
    expect(user.name).toBe('John');
  });
});
```

---

## 18. Using Plugins

### Registering Plugins

```typescript
const builder = DotpressApplication.createBuilder();

// Built-in plugins
builder.usePlugin(new AuthPlugin({ jwt: { secret: '...' } }));
builder.usePlugin(new SwaggerPlugin({ title: 'My API' }));
builder.usePlugin(new WebSocketPlugin({ gateways: [ChatGateway] }));

const app = builder.build();
await app.start(3000);
```

### Creating Custom Plugins

```typescript
import { IDotpressPlugin } from '@dotpress/core';

class CorsPlugin implements IDotpressPlugin {
  name = 'cors';

  onRegister(services) {
    // Register any services this plugin needs
  }

  onBuild(app) {
    // Add middleware
    app.use(async (ctx, next) => {
      ctx.response.setHeader('Access-Control-Allow-Origin', '*');
      ctx.response.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE');
      await next();
    });
  }

  async onStart() {
    console.log('CORS plugin started');
  }

  async onStop() {
    console.log('CORS plugin stopped');
  }
}
```

---

## 19. CLI Scaffolding

The Dotpress CLI helps generate boilerplate code:

```bash
# Install globally
pnpm add -g @dotpress/cli

# Generate a new project
dotpress new my-app

# Generate a controller
dotpress generate controller User

# Generate a service
dotpress generate service User

# Generate a command (CQRS)
dotpress generate command CreateUser

# Generate a query (CQRS)
dotpress generate query GetUser
```

---

## Quick Reference: Full Application Example

```typescript
import 'reflect-metadata';
import { DotpressApplication, Controller, ControllerBase, Get, Post, FromBody, FromRoute } from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';
import { AuthPlugin, Authorize } from '@dotpress/auth';
import { SwaggerPlugin } from '@dotpress/swagger';
import { Mediator } from '@dotpress/mediatr';

// Controller
@Controller('/api/tasks')
@Authorize()
class TaskController extends ControllerBase {
  constructor(private mediator: Mediator) { super(); }

  @Get()
  async list() {
    const tasks = await this.mediator.send(new GetTasksQuery());
    return this.Ok(tasks);
  }

  @Post()
  async create(@FromBody() dto: { title: string }) {
    const result = await this.mediator.send(new CreateTaskCommand(dto.title));
    return this.Created(result);
  }
}

// Bootstrap
const builder = DotpressApplication.createBuilder();

builder.useHttpAdapter(expressAdapter());
builder.configuration.addJsonFile('appsettings.json');
builder.usePlugin(new AuthPlugin({ jwt: { secret: process.env.JWT_SECRET } }));
builder.usePlugin(new SwaggerPlugin({ title: 'Task API', version: '1.0' }));

const app = builder.build();
app.mapControllers();

await app.start(3000);
```

---

*Dotpress Framework — Usage Guide v0.1.0*
*Copyright 2529labs*
