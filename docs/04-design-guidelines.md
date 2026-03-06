# Dotpress Framework — Design Guidelines

**Version:** 0.1.0
**Organization:** 2529labs
**Last Updated:** March 2026

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Core Design Principles](#2-core-design-principles)
3. [Code Style & Conventions](#3-code-style--conventions)
4. [Naming Conventions](#4-naming-conventions)
5. [Dependency Injection Guidelines](#5-dependency-injection-guidelines)
6. [Controller Design](#6-controller-design)
7. [Service Layer Design](#7-service-layer-design)
8. [Error Handling Guidelines](#8-error-handling-guidelines)
9. [Plugin Development Guidelines](#9-plugin-development-guidelines)
10. [ORM & Data Access Guidelines](#10-orm--data-access-guidelines)
11. [CQRS Guidelines](#11-cqrs-guidelines)
12. [Testing Guidelines](#12-testing-guidelines)
13. [API Design Guidelines](#13-api-design-guidelines)
14. [Security Guidelines](#14-security-guidelines)
15. [Performance Guidelines](#15-performance-guidelines)
16. [Package Development Guidelines](#16-package-development-guidelines)

---

## 1. Purpose

This document defines the design principles, conventions, and guidelines for developing with and contributing to the Dotpress framework. Following these guidelines ensures consistency, maintainability, and high code quality across the ecosystem.

---

## 2. Core Design Principles

### 2.1 Composition Over Inheritance

Prefer composing behavior through plugins, middleware, filters, and DI rather than deep class hierarchies.

**Do:**
```typescript
@Controller('/api/users')
@UseFilter(LoggingFilter)
@UseFilter(ValidateModelFilter)
class UserController extends ControllerBase { }
```

**Don't:**
```typescript
class BaseController extends LoggingController extends ValidatingController { }
```

### 2.2 Program to Interfaces

Define contracts via interfaces and `InjectionToken<T>`. Implementations should be swappable.

**Do:**
```typescript
const IUserService = new InjectionToken<IUserService>('IUserService');
services.addScoped(IUserService, UserService);
```

**Don't:**
```typescript
services.addScoped(UserService, UserService); // Concrete → Concrete
```

### 2.3 Single Responsibility

Each class, method, and package should have one clear responsibility.

- Controllers handle HTTP mapping only — no business logic
- Services encapsulate business logic — no HTTP concerns
- Handlers process one command or query — no side effects beyond their scope

### 2.4 Explicit Over Implicit

Make behavior visible and predictable. Decorators, typed tokens, and explicit registrations are preferred over magic strings and conventions that are hard to trace.

### 2.5 Fail Fast

Detect and report errors as early as possible:
- Validate at system boundaries (controller input, external API responses)
- Use `ErrorOr<T>` to make failure paths explicit
- Detect circular dependencies at DI resolution time
- Detect duplicate routes at registration time

---

## 3. Code Style & Conventions

### 3.1 TypeScript Configuration

All code MUST use strict TypeScript:

```json
{
  "strict": true,
  "noImplicitAny": true,
  "strictNullChecks": true,
  "noUnusedLocals": true,
  "noUnusedParameters": true
}
```

### 3.2 Module System

- Use **ESM** (`import`/`export`) exclusively in source code
- Never use `require()` in source files
- Use `export` for public API; avoid `export default`

### 3.3 Async/Await

- Use `async`/`await` for all asynchronous code
- Never use raw `.then()`/`.catch()` chains
- Always handle or propagate errors from async operations

### 3.4 Decorators

- Use decorators for metadata annotation, not for logic
- Decorator order matters — apply from bottom to top (closest to the method first)
- Keep decorator implementations simple and side-effect-free

### 3.5 File Organization

Each source file should contain one primary export:

```
src/
├── di/
│   ├── service-collection.ts     ← class ServiceCollection
│   ├── service-provider.ts       ← class ServiceProvider
│   ├── service-scope.ts          ← class ServiceScope
│   └── injection-token.ts        ← class InjectionToken
├── http/
│   ├── http-context.ts           ← class HttpContext
│   └── middleware-pipeline.ts    ← class MiddlewarePipeline
└── index.ts                      ← Re-exports public API
```

### 3.6 Import Order

```typescript
// 1. Node.js built-ins
import { EventEmitter } from 'events';

// 2. External packages
import { DataSource } from 'typeorm';

// 3. Internal packages (@dotpress/*)
import { InjectionToken } from '@dotpress/core';

// 4. Relative imports
import { UserService } from './user.service';
```

---

## 4. Naming Conventions

### 4.1 General Rules

| Element | Convention | Example |
|---|---|---|
| **Classes** | PascalCase | `UserController`, `OrderService` |
| **Interfaces** | PascalCase with `I` prefix | `IUserService`, `IHttpAdapter` |
| **Methods** | camelCase | `findById()`, `createOrder()` |
| **Properties** | camelCase | `firstName`, `isActive` |
| **Constants** | UPPER_SNAKE_CASE | `MAX_RETRIES`, `DEFAULT_PORT` |
| **Enums** | PascalCase (members too) | `ErrorType.Validation` |
| **Files** | kebab-case | `user-controller.ts`, `service-collection.ts` |
| **Packages** | kebab-case with `@dotpress/` prefix | `@dotpress/adapter-express` |
| **InjectionTokens** | PascalCase with `I` prefix | `IUserService`, `ILogger` |

### 4.2 Controller Naming

```typescript
// File: user.controller.ts
@Controller('/api/users')
class UserController extends ControllerBase { }

// File: order.controller.ts
@Controller('/api/orders')
class OrderController extends ControllerBase { }
```

### 4.3 Service Naming

```typescript
// Interface + Implementation
interface IUserService { }
class UserService implements IUserService { }

// Token
const IUserService = new InjectionToken<IUserService>('IUserService');
```

### 4.4 CQRS Naming

```typescript
// Commands: Verb + Noun + "Command"
class CreateOrderCommand extends Command<Order> { }
class UpdateUserEmailCommand extends Command<void> { }

// Queries: "Get" + Noun + "Query"
class GetOrderByIdQuery extends Query<Order> { }
class GetActiveUsersQuery extends Query<User[]> { }

// Handlers: Same name + "Handler"
class CreateOrderHandler implements ICommandHandler<CreateOrderCommand, Order> { }
class GetOrderByIdHandler implements IQueryHandler<GetOrderByIdQuery, Order> { }

// Notifications: Noun + Past Tense Verb + "Notification"
class OrderCreatedNotification extends Notification { }
class UserEmailUpdatedNotification extends Notification { }
```

### 4.5 Error Naming

```typescript
// AppError codes: Domain.Reason
AppError.validation('User.InvalidEmail', 'Email format is invalid');
AppError.notFound('Order.NotFound', 'Order does not exist');
AppError.conflict('User.DuplicateEmail', 'Email already in use');
```

---

## 5. Dependency Injection Guidelines

### 5.1 Lifetime Selection

| Choose | When |
|---|---|
| **Singleton** | Stateless services, configuration, caches, loggers |
| **Scoped** | Stateful per-request services: DbContext, user context, unit of work |
| **Transient** | Lightweight, disposable utilities with no shared state |

### 5.2 Rules

1. **Never** resolve a scoped service from a singleton — it will live beyond the request
2. **Always** use `InjectionToken<T>` for service registration — avoid string keys
3. **Prefer** constructor injection over `@FromServices` — it's more testable
4. **Avoid** service locator pattern — don't pass `ServiceProvider` around; inject specific dependencies
5. **Keep** constructors lean — no logic, only assignments

### 5.3 Registration Pattern

```typescript
// Good: Register in the builder phase
builder.services.addScoped(IUserService, UserService);
builder.services.addSingleton(ILogger, ConsoleLogger);

// Good: Use @Injectable for auto-registration
@Injectable()
class EmailService { }

// Bad: Resolving during registration
const service = builder.services.buildServiceProvider().resolve(IUserService); // Don't
```

---

## 6. Controller Design

### 6.1 Thin Controllers

Controllers should ONLY:
- Accept HTTP input (via parameter binding decorators)
- Delegate to services or mediator
- Map results to action results

```typescript
// Good: Thin controller using ControllerBase helpers
@Controller('/api/orders')
class OrderController extends ControllerBase {
  constructor(private orderService: IOrderService) { super(); }

  @Post()
  async create(@FromBody() dto: CreateOrderDto) {
    const result = await this.orderService.create(dto);
    return this.CreatedFromErrorOr(result, `/api/orders/${result.value?.id}`);
  }

  // Use ValidationProblem for multiple validation errors
  @Put(':id')
  async update(@FromRoute('id') id: string, @FromBody() dto: UpdateOrderDto) {
    const errors = validate(dto);
    if (errors.length > 0) return this.ValidationProblem(errors);
    const result = await this.orderService.update(id, dto);
    return this.FromErrorOr(result);
  }

  // Use HandleException for unexpected errors
  @Delete(':id')
  async remove(@FromRoute('id') id: string) {
    try {
      await this.orderService.remove(id);
      return this.NoContent();
    } catch (error) {
      return this.HandleException(error);
    }
  }
}

// Bad: Fat controller with business logic
@Controller('/api/orders')
class OrderController extends ControllerBase {
  @Post()
  async create(@FromBody() dto: CreateOrderDto) {
    // Don't: business logic in controller
    const user = await this.db.users.find(dto.userId);
    if (!user) return this.NotFound();
    const order = new Order();
    order.total = dto.items.reduce((sum, i) => sum + i.price, 0);
    // ...50 more lines
  }
}
```

### 6.2 Action Result Consistency

Always return typed action results from controllers. Never directly write to `ctx.response` inside controller methods that use the action result pattern.

### 6.3 Route Naming

- Use plural nouns for resource collections: `/api/users`, `/api/products`
- Use URL parameters for specific resources: `/api/users/:id`
- Use nested routes for sub-resources: `/api/orders/:id/items`
- Use verbs only for non-CRUD operations: `/api/orders/:id/cancel`

---

## 7. Service Layer Design

### 7.1 Return ErrorOr<T>

Services should return `ErrorOr<T>` for operations that can fail with expected errors:

```typescript
class UserService {
  async createUser(dto: CreateUserDto): Promise<ErrorOr<User>> {
    if (!isValidEmail(dto.email)) {
      return ErrorOr.failure(
        AppError.validation('User.InvalidEmail', 'Invalid email format')
      );
    }
    const user = await this.repo.save(new User(dto));
    return ErrorOr.success(user);
  }
}
```

### 7.2 Service Boundaries

- Services should not know about HTTP (no `HttpContext`, no status codes)
- Services should not know about other services' internals — communicate via interfaces
- Services should own their data access — don't share `DbSet` instances between services

### 7.3 No Circular Dependencies

If Service A needs Service B and Service B needs Service A, extract the shared behavior into a third service.

---

## 8. Error Handling Guidelines

### 8.1 Use ErrorOr<T> for Expected Errors

```typescript
// Expected: User might not exist
async findUser(id: string): Promise<ErrorOr<User>> {
  const user = await this.repo.findById(id);
  if (!user) {
    return ErrorOr.failure(AppError.notFound('User.NotFound', 'User not found'));
  }
  return ErrorOr.success(user);
}
```

### 8.2 Use Exceptions for Exceptional Situations

```typescript
// Exceptional: Database connection lost
async findUser(id: string): Promise<User> {
  // Let the database connection error propagate as an exception
  // The global error handler catches it and returns 500
  return this.repo.findById(id);
}
```

### 8.3 Error Code Format

Use the pattern `Domain.Reason`:

```
User.NotFound
User.DuplicateEmail
User.InvalidPassword
Order.InsufficientStock
Order.AlreadyShipped
Payment.Declined
Payment.Timeout
```

### 8.4 Never Swallow Errors

```typescript
// Bad
try { await riskyOperation(); } catch (e) { /* silent */ }

// Good
try {
  await riskyOperation();
} catch (e) {
  logger.error('Operation failed', e);
  throw e; // or return ErrorOr.failure(...)
}
```

---

## 9. Plugin Development Guidelines

### 9.1 Plugin Structure

```typescript
class MyPlugin implements IDotpressPlugin {
  name = 'my-plugin';
  dependencies = []; // List other plugin names if needed

  onRegister(services: ServiceCollection) {
    // Register services this plugin provides
  }

  onBuild(app: DotpressApplication) {
    // Add middleware, configure routes
  }

  async onStart() {
    // Initialize connections, start background tasks
  }

  async onStop() {
    // Clean up resources, close connections
  }
}
```

### 9.2 Plugin Rules

1. **Self-contained** — A plugin must register all services it needs
2. **Declare dependencies** — If your plugin needs another plugin, list it in `dependencies`
3. **Graceful shutdown** — Always implement `onStop` if `onStart` acquires resources
4. **No global state** — Use DI for shared state, not module-level variables
5. **Document configuration** — Clearly define what options the plugin accepts

### 9.3 Plugin Naming

- Package: `@dotpress/my-feature`
- Plugin class: `MyFeaturePlugin`
- Plugin name string: `'my-feature'`

---

## 10. ORM & Data Access Guidelines

### 10.1 DbContext per Request

Always register `DbContext` as scoped:

```typescript
builder.services.addScoped(AppDbContext, AppDbContext);
```

### 10.2 Use saveChanges()

Batch all changes and call `saveChanges()` once, rather than saving after each individual operation:

```typescript
// Good
db.products.add(product1);
db.products.add(product2);
db.orders.add(order);
await db.saveChanges(); // Single batch

// Bad
await db.products.save(product1); // 3 separate operations
await db.products.save(product2);
await db.orders.save(order);
```

### 10.3 Use Transactions for Multi-Entity Operations

```typescript
await db.beginTransaction();
try {
  // Multiple operations
  await db.saveChanges();
  await db.commit();
} catch {
  await db.rollback();
  throw;
}
```

### 10.4 Entity Configuration

Prefer fluent configuration in `IEntityTypeConfiguration` classes over decorator-heavy entities:

```typescript
// user.configuration.ts
class UserConfiguration implements IEntityTypeConfiguration<User> {
  objectClass() { return User; }
  configure(builder: EntityTypeBuilder<User>) {
    builder.toTable('users');
    builder.hasKey('Id');
    builder.property('Email').isRequired().hasMaxLength(255);
    builder.property('Name').isRequired().hasMaxLength(100);
  }
}
```

### 10.5 Auto-Load Configurations from a Directory

For large projects, use directory scanning instead of manually listing configurations:

```typescript
const ormPlugin = await OrmPlugin.create({
  type: 'postgres',
  database: 'mydb',
  configurationDir: './src/data/configurations',
  configurationDirOptions: { recursive: true },
});
```

Configuration files must match the pattern `*.configuration.ts` or `*.config.ts` by default.

### 10.6 DbContext Registration

Register your `DbContext` subclass via the ORM plugin instead of manually adding it to DI:

```typescript
builder.use(orm({
  type: 'postgres',
  database: 'mydb',
  dbContext: AppDbContext,
  dbContextLifetime: 'scoped',  // Recommended for per-request isolation
}));
```

---

## 11. CQRS Guidelines

### 11.1 Command vs Query

| Use Command when | Use Query when |
|---|---|
| Creating, updating, or deleting data | Reading data |
| Side effects are expected | No side effects |
| Returns the created/modified resource | Returns data only |

### 11.2 Handler Rules

1. **One handler per command/query** — no multi-handler commands
2. **Handlers should be stateless** — use injected services for state
3. **Keep handlers focused** — if a handler does too much, split the command
4. **Use notifications for side effects** — after a command completes, publish a notification for secondary effects (emails, logging, cache invalidation)

### 11.3 Pipeline Behavior Order

Register behaviors in order of execution:

```
1. LoggingBehavior      ← Always first (captures everything)
2. ValidationBehavior   ← Reject invalid input early
3. AuthorizationBehavior ← Check permissions before execution
4. PerformanceBehavior  ← Measure actual handler time
5. [Handler]            ← Business logic
```

### 11.4 Validation Guidelines

1. **One validator per command/query** — keep validators focused on a single request type
2. **Use `AbstractValidator`** — extend it rather than implementing `IValidator` manually
3. **Prefer built-in rules** — use `notEmpty()`, `emailAddress()`, `maxLength()` etc. before `must()`
4. **Use `When()`/`Unless()` for conditional validation** — don't use if/else in validators
5. **Set meaningful error codes** — use `withErrorCode('User.InvalidEmail')` for programmatic handling
6. **Register validators with `ValidatorRegistry`** — don't call validators manually in handlers
7. **Handle `ValidationException` in controllers** — map failures to `BadRequest` responses

```typescript
// Good: Focused validator with clear rules
class CreateUserValidator extends AbstractValidator<CreateUserCommand> {
  constructor() {
    super();
    this.ruleFor(x => x.email)
      .notEmpty().withMessage('Email is required')
      .emailAddress().withErrorCode('User.InvalidEmail');
    this.ruleFor(x => x.name)
      .notEmpty()
      .minLength(2)
      .maxLength(100);
  }
}

// Good: Conditional validation
class UpdateProfileValidator extends AbstractValidator<UpdateProfileCommand> {
  constructor() {
    super();
    this.ruleFor(x => x.password)
      .minLength(8)
      .matches(/[A-Z]/, 'Must contain uppercase')
      .when(x => x.password !== undefined);
  }
}
```

---

## 12. Testing Guidelines

### 12.1 Test Structure

Follow the **Arrange-Act-Assert** pattern:

```typescript
it('should create a user', async () => {
  // Arrange
  const dto = { name: 'John', email: 'john@test.com' };
  const service = new UserService(mockRepo);

  // Act
  const result = await service.create(dto);

  // Assert
  expect(result.isSuccess).toBe(true);
  expect(result.value.name).toBe('John');
});
```

### 12.2 Test Types

| Type | Purpose | Tools |
|---|---|---|
| **Unit** | Test isolated logic | `MockServiceCollection`, vi.fn() |
| **Integration** | Test full pipeline | `TestServer` |
| **Contract** | Test API shape | `TestServer` + response assertions |

### 12.3 Testing Rules

1. **Test behavior, not implementation** — assert outcomes, not internal calls
2. **Use the testing package** — `TestServer` and `MockServiceCollection` are provided for a reason
3. **Mock at service boundaries** — mock interfaces, not implementations
4. **Name tests descriptively** — `'should return 404 when user does not exist'` not `'test getUser'`
5. **One assertion per test** (when reasonable) — easier to debug failures

### 12.4 File Naming

```
src/
├── user.service.ts
└── __tests__/
    └── user.service.test.ts
```

---

## 13. API Design Guidelines

### 13.1 RESTful Conventions

| Operation | Method | Route | Status |
|---|---|---|---|
| List | GET | `/api/resources` | 200 |
| Get one | GET | `/api/resources/:id` | 200 / 404 |
| Create | POST | `/api/resources` | 201 |
| Full update | PUT | `/api/resources/:id` | 200 / 404 |
| Partial update | PATCH | `/api/resources/:id` | 200 / 404 |
| Delete | DELETE | `/api/resources/:id` | 204 / 404 |

### 13.2 Response Envelope Format

All action results use a consistent envelope format. **Always** use the built-in action result classes — they produce this format automatically.

Successful responses:

```json
{
  "success": true,
  "data": {
    "id": "123",
    "name": "Product",
    "price": 29.99
  }
}
```

Error responses (single message):

```json
{
  "success": false,
  "error": "NotFound",
  "message": "Product not found"
}
```

Validation error responses (multiple errors):

```json
{
  "success": false,
  "errors": [
    { "code": "User.InvalidEmail", "message": "Email format is invalid" },
    { "code": "User.NameRequired", "message": "Name is required" }
  ]
}
```

### 13.3 Pagination

Use query parameters for pagination:

```
GET /api/users?page=1&pageSize=20
```

Response should include pagination metadata:

```json
{
  "data": [...],
  "page": 1,
  "pageSize": 20,
  "totalCount": 150,
  "totalPages": 8
}
```

### 13.4 Versioning

Use URL-based versioning when needed:

```
/api/v1/users
/api/v2/users
```

---

## 14. Security Guidelines

### 14.1 Authentication

- Always use the `@Authorize` decorator for protected endpoints
- Use `@AllowAnonymous` sparingly and intentionally
- Never store JWT secrets in source code — use environment variables
- Set appropriate token expiry times

### 14.2 Authorization

- Use `@RequirePermission()` for fine-grained access control
- Apply the principle of least privilege
- Validate authorization in the service layer, not just the controller

### 14.3 Input Validation

- Always validate input at the controller boundary using `ValidateModelFilter`
- Never trust client input — validate types, ranges, and formats
- Sanitize strings to prevent injection attacks

### 14.4 Data Protection

- Never expose internal IDs, stack traces, or database errors in API responses
- Use `ErrorOr<T>` to control what error information reaches the client
- Log detailed errors server-side; return sanitized errors to clients

### 14.5 Configuration Security

- Use environment variables for secrets: `${JWT_SECRET}`, `${DATABASE_URL}`
- Never commit `.env` files or `appsettings.local.json` to version control
- Use different configurations per environment (dev, staging, production)

---

## 15. Performance Guidelines

### 15.1 DI Lifetime Optimization

- Use **singleton** for stateless services — avoids repeated construction
- Use **scoped** only when per-request isolation is genuinely needed
- Avoid **transient** for heavy objects — each resolution creates a new instance

### 15.2 Database

- Use `saveChanges()` to batch operations — reduces round-trips
- Use transactions for multi-entity operations — ensures consistency and reduces lock time
- Query only the fields you need — avoid `SELECT *`
- Use indexes for frequently queried columns (configure via `ModelBuilder`)

### 15.3 CQRS

- Use `PerformanceBehavior` to identify slow handlers
- Use `FireAndForget` publish strategy for non-critical notifications
- Keep queries read-only — no write operations in query handlers

### 15.4 Middleware

- Order middleware by frequency of short-circuiting — put auth checks early
- Avoid heavy computation in middleware — delegate to services
- Use singleton middleware instances when they are stateless

### 15.5 Caching

- Cache frequently accessed, rarely changing data at the singleton level
- Invalidate caches via notifications when data changes
- Set appropriate TTLs — don't cache forever

---

## 16. Package Development Guidelines

### 16.1 Package Structure

```
packages/my-feature/
├── src/
│   ├── index.ts              ← Public API exports only
│   ├── my-feature.plugin.ts  ← Plugin class
│   ├── my-feature.service.ts ← Core service
│   └── __tests__/
│       └── my-feature.test.ts
├── package.json
├── tsconfig.json
└── tsup.config.ts
```

### 16.2 Public API (index.ts)

Export ONLY the public API. Internal implementation details should not be exported:

```typescript
// Good: Explicit public API
export { MyFeaturePlugin } from './my-feature.plugin';
export { MyFeatureService } from './my-feature.service';
export type { MyFeatureOptions } from './types';

// Bad: Barrel export of everything
export * from './internal-helper';
export * from './implementation-detail';
```

### 16.3 Peer Dependencies

- `@dotpress/core` should always be a **peer dependency**, never a direct dependency
- External libraries (Express, Fastify, TypeORM) should be **peer dependencies**
- Only include runtime utilities as direct dependencies

### 16.4 Build Configuration

Every package must produce:
- ESM output (`.js`)
- CJS output (`.cjs`)
- TypeScript declarations (`.d.ts`)
- Source maps (`.map`)

### 16.5 Versioning

- Use **changesets** for version management
- Follow **semantic versioning** (major.minor.patch)
- Breaking changes require a major version bump
- Document all changes in changelogs

---

## Summary Checklist

When developing with Dotpress, verify:

- [ ] Controllers are thin — business logic lives in services
- [ ] Services return `ErrorOr<T>` for fallible operations
- [ ] DI lifetimes are correct (especially scoped vs singleton)
- [ ] Interfaces are defined for all service contracts
- [ ] Error codes follow `Domain.Reason` format
- [ ] Routes follow RESTful conventions
- [ ] Input is validated at system boundaries
- [ ] Secrets are in environment variables, not source code
- [ ] Tests cover both success and failure paths
- [ ] Plugins declare their dependencies
- [ ] No circular dependencies between services

---

*Dotpress Framework — Design Guidelines v0.1.0*
*Copyright 2529labs*
