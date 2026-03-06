# Dotpress Framework — Architecture Documentation

**Version:** 0.1.0
**Organization:** 2529labs
**Last Updated:** March 2026

---

## Table of Contents

1. [Architectural Overview](#1-architectural-overview)
2. [Monorepo Architecture](#2-monorepo-architecture)
3. [Dependency Injection System](#3-dependency-injection-system)
4. [HTTP Abstraction & Adapter Pattern](#4-http-abstraction--adapter-pattern)
5. [Request Pipeline](#5-request-pipeline)
6. [Routing Engine](#6-routing-engine)
7. [MVC & Controller Architecture](#7-mvc--controller-architecture)
8. [Plugin System](#8-plugin-system)
9. [CQRS Architecture (MediaTR)](#9-cqrs-architecture-mediatr)
10. [ORM Architecture (Entity Framework Pattern)](#10-orm-architecture-entity-framework-pattern)
11. [Event Sourcing Architecture](#11-event-sourcing-architecture)
12. [Error Handling Architecture](#12-error-handling-architecture)
13. [Configuration Architecture](#13-configuration-architecture)
14. [Package Dependency Graph](#14-package-dependency-graph)
15. [Key Design Decisions](#15-key-design-decisions)

---

## 1. Architectural Overview

Dotpress follows a **layered, plugin-based architecture** inspired by ASP.NET Core. The framework is decomposed into independent packages, each responsible for a specific concern, all orchestrated by a central application host.

### High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        Application Code                          │
│              (Controllers, Services, Handlers)                   │
├──────────────────────────────────────────────────────────────────┤
│                          Plugins                                 │
│    ┌───────┐ ┌────────┐ ┌───────┐ ┌──────┐ ┌────────────────┐  │
│    │ Auth  │ │Swagger │ │ Jobs  │ │  WS  │ │ Event Sourcing │  │
│    └───────┘ └────────┘ └───────┘ └──────┘ └────────────────┘  │
├──────────────────────────────────────────────────────────────────┤
│                     Feature Packages                             │
│           ┌──────────┐        ┌──────────┐                      │
│           │ MediaTR  │        │   ORM    │                      │
│           └──────────┘        └──────────┘                      │
├──────────────────────────────────────────────────────────────────┤
│                       @dotpress/core                             │
│  ┌─────┐ ┌──────┐ ┌────────┐ ┌─────────┐ ┌────────┐ ┌───────┐│
│  │ DI  │ │ HTTP │ │ Router │ │   MVC   │ │Filters │ │Config ││
│  └─────┘ └──────┘ └────────┘ └─────────┘ └────────┘ └───────┘│
├──────────────────────────────────────────────────────────────────┤
│                     HTTP Adapters                                │
│      ┌─────────┐    ┌─────────┐    ┌──────────────┐            │
│      │ Express │    │ Fastify │    │ Native Node  │            │
│      └─────────┘    └─────────┘    └──────────────┘            │
├──────────────────────────────────────────────────────────────────┤
│                       Node.js Runtime                            │
└──────────────────────────────────────────────────────────────────┘
```

### Architectural Principles

1. **Composition over Inheritance** — Features are composed via plugins and DI, not class hierarchies
2. **Inversion of Control** — The framework calls application code, not the other way around
3. **Separation of Concerns** — Each package owns a single domain
4. **Abstraction over Implementation** — Core defines interfaces; packages provide implementations
5. **Convention over Configuration** — Sensible defaults reduce boilerplate
6. **Open/Closed Principle** — The framework is extensible via plugins without modifying core

---

## 2. Monorepo Architecture

### Structure

Dotpress uses a **pnpm workspace monorepo** orchestrated by **Turborepo**.

```
dotpress/
├── packages/
│   ├── core/              ← Foundation (DI, HTTP, MVC, Routing, Plugins)
│   ├── adapter-express/   ← Express.js adapter
│   ├── adapter-fastify/   ← Fastify adapter
│   ├── adapter-node/      ← Native Node.js adapter
│   ├── mediatr/           ← CQRS implementation
│   ├── orm/               ← Database abstraction
│   ├── auth/              ← Authentication & authorization
│   ├── event-sourcing/    ← Event sourcing
│   ├── jobs/              ← Background jobs
│   ├── swagger/           ← OpenAPI generation
│   ├── websockets/        ← WebSocket support
│   ├── testing/           ← Test utilities
│   └── cli/               ← CLI scaffolding
├── turbo.json             ← Build pipeline definitions
└── pnpm-workspace.yaml    ← Workspace package paths
```

### Build Pipeline

Turborepo manages task dependencies:

```
build → each package builds independently
test  → depends on build
lint  → independent
clean → removes dist/ and .turbo/ directories
```

### Dual Module Output

Every package produces both ESM and CJS outputs:

```
package/dist/
├── index.js       ← ESM (default)
├── index.cjs      ← CommonJS
├── index.d.ts     ← TypeScript declarations
└── index.js.map   ← Source maps
```

---

## 3. Dependency Injection System

### Container Architecture

```
┌─────────────────────────────────────────────┐
│              ServiceCollection               │
│  (Registration phase — builder pattern)      │
│                                              │
│  addSingleton(token, impl)                   │
│  addScoped(token, impl)                      │
│  addTransient(token, impl)                   │
│                                              │
│         ▼  buildServiceProvider()             │
├─────────────────────────────────────────────┤
│              ServiceProvider                  │
│  (Resolution phase — immutable)              │
│                                              │
│  resolve<T>(token): T                        │
│  createScope(): ServiceScope                 │
│                                              │
│  ┌───────────────────────────────┐           │
│  │     Singleton Container       │           │
│  │  (Lives for app lifetime)     │           │
│  └───────────────────────────────┘           │
│                                              │
│  ┌───────────────────────────────┐           │
│  │      ServiceScope             │           │
│  │  ┌─────────────────────────┐  │           │
│  │  │  Scoped Container       │  │           │
│  │  │ (Lives per HTTP request)│  │           │
│  │  └─────────────────────────┘  │           │
│  └───────────────────────────────┘           │
└─────────────────────────────────────────────┘
```

### Service Lifetimes

| Lifetime | Creation | Disposal | Use Case |
|---|---|---|---|
| **Singleton** | Once per application | On app shutdown | Stateless services, caches, config |
| **Scoped** | Once per scope (request) | On scope disposal | DbContext, per-request state |
| **Transient** | Every resolution | Not tracked | Lightweight, stateless utilities |

### Resolution Strategy

1. Check if the token has a singleton instance → return it
2. Check if the current scope has a scoped instance → return it
3. Check if the token is registered → create a new instance
4. Use reflect-metadata to discover constructor dependencies
5. Recursively resolve each dependency
6. Detect circular dependencies (throws `CircularDependencyError`)

### InjectionToken<T>

Type-safe service keys that enable interface-based programming:

```
InjectionToken<IUserService> → string key + TypeScript type parameter
                              ↓
ServiceCollection.addScoped(IUserService, UserService)
                              ↓
ServiceProvider.resolve(IUserService) → IUserService (typed)
```

---

## 4. HTTP Abstraction & Adapter Pattern

### Adapter Interface

```
            IHttpAdapter (interface)
           /         |          \
          /          |           \
ExpressAdapter  FastifyAdapter  NodeAdapter
    │               │               │
    ▼               ▼               ▼
  Express         Fastify      http.createServer
```

### HTTP Context Flow

```
Incoming HTTP Request
        │
        ▼
┌──────────────────┐
│   HTTP Adapter   │ ← Converts framework-specific req/res
│  (Express, etc.) │   into Dotpress abstractions
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│   HttpContext     │
│  ┌─────────────┐ │
│  │ IHttpRequest │ │  ← Method, URL, headers, body, params
│  └─────────────┘ │
│  ┌──────────────┐│
│  │ IHttpResponse ││  ← Status, headers, body, json()
│  └──────────────┘│
│  ┌──────────────┐│
│  │ServiceScope   ││  ← Request-scoped DI container
│  └──────────────┘│
│  ┌──────────────┐│
│  │ User/Claims  ││  ← Authentication identity (if auth enabled)
│  └──────────────┘│
└──────────────────┘
```

### Key Design: Adapter Abstraction

The core framework never imports Express, Fastify, or Node.js HTTP directly. Instead, it programs against `IHttpAdapter`, `IHttpRequest`, and `IHttpResponse` interfaces. This allows:

- Swapping HTTP servers without changing application code
- Testing without a real HTTP server
- Framework-agnostic middleware

---

## 5. Request Pipeline

### Full Request Lifecycle

```
HTTP Request
     │
     ▼
┌─────────────────────────────────────┐
│         HTTP Adapter                 │
│   (Express/Fastify/Node converts    │
│    to IHttpRequest/IHttpResponse)    │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│       Create HttpContext             │
│   (Request + Response + new Scope)   │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│       Middleware Pipeline             │
│                                      │
│  ┌──────────┐ ┌──────────┐          │
│  │Logging MW│→│ CORS MW  │→ ...     │
│  └──────────┘ └──────────┘          │
│                                      │
│  (Each calls next() or short-circuits│
│   by writing a response directly)    │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│          Router (Trie)               │
│                                      │
│  Match URL path → Route handler      │
│  Extract URL parameters (:id)        │
│  404 if no match                     │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│       Filter Pipeline                │
│                                      │
│  ┌─────────────────────────────────┐│
│  │ onActionExecuting (before)      ││
│  │  - ValidateModelFilter          ││
│  │  - AuthorizeFilter              ││
│  │  - LoggingFilter                ││
│  └────────────┬────────────────────┘│
│               │                      │
│               ▼                      │
│  ┌─────────────────────────────────┐│
│  │    Controller Action Method     ││
│  │  (Parameter binding + execution)││
│  └────────────┬────────────────────┘│
│               │                      │
│               ▼                      │
│  ┌─────────────────────────────────┐│
│  │ onActionExecuted (after)        ││
│  │  - LoggingFilter                ││
│  └─────────────────────────────────┘│
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│       Action Result Execution        │
│  Results wrapped in envelope:       │
│  OkResult → 200 {success,data}     │
│  NotFoundResult → 404 {success,    │
│    error,message}                    │
│  CreatedResult → 201 {success,     │
│    data} + Location header           │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│       Dispose Request Scope          │
│  (Clean up scoped services)          │
└──────────────┬──────────────────────┘
               │
               ▼
          HTTP Response
```

### Middleware vs Filters

| Aspect | Middleware | Filters |
|---|---|---|
| **Scope** | All requests | Controller actions only |
| **Runs** | Before routing | After routing, around action |
| **Access** | HttpContext | HttpContext + action metadata |
| **Use for** | CORS, logging, auth check | Validation, authorization, timing |
| **Short-circuit** | Don't call `next()` | Set result on context |

---

## 6. Routing Engine

### Trie-Based Router

The router uses a **trie (prefix tree)** data structure for O(path-segment-count) route matching:

```
Root (/)
├── api
│   ├── users          → GET: listUsers, POST: createUser
│   │   └── :id        → GET: getUser, PUT: updateUser, DELETE: deleteUser
│   ├── products       → GET: listProducts
│   │   └── :id        → GET: getProduct
│   └── orders
│       └── :id
│           └── items  → GET: getOrderItems
└── health             → GET: healthCheck
```

### Route Matching Priority

1. **Exact match** — `/api/users` matches before `/api/:resource`
2. **Parameterized** — `/api/users/:id` matches `/api/users/123`
3. **Wildcard** — `/static/*` matches `/static/css/style.css`

### Parameter Extraction

When a route like `/api/users/:id` matches `/api/users/42`:
- The router extracts `{ id: '42' }` into `HttpContext.request.params`

---

## 7. MVC & Controller Architecture

### Decorator-Driven Discovery

```
@Controller('/api/users')                    ← Metadata: route prefix
class UserController extends ControllerBase {
  @Get(':id')                                ← Metadata: HTTP method + route suffix
  @UseFilter(AuthFilter)                     ← Metadata: filters
  getUser(
    @FromRoute('id') id: string              ← Metadata: parameter source
  ) {}
}
```

At startup, `mapControllers()`:

1. Scans all classes with `@Controller` metadata
2. Extracts route prefix from controller decorator
3. For each method with `@Get`/`@Post`/etc., combines prefix + method route
4. Registers the combined route in the trie router
5. Creates a handler that:
   a. Resolves the controller from the scoped DI container
   b. Reads parameter binding metadata
   c. Extracts values from request (body, params, query, headers)
   d. Calls the action method with bound parameters
   e. Executes the returned action result

### Controller Lifecycle

```
HTTP Request
     │
     ▼
Create Request Scope
     │
     ▼
Resolve Controller (scoped — new instance per request)
     │
     ▼
Bind Parameters (decorators → request data)
     │
     ▼
Execute Action Method
     │
     ▼
Execute Action Result
     │
     ▼
Dispose Scope (controller is garbage collected)
```

---

## 8. Plugin System

### Plugin Lifecycle

```
Application Builder Phase              Application Runtime Phase
┌─────────────────────────┐            ┌──────────────────────┐
│                         │            │                      │
│  1. onRegister()        │            │  3. onStart()        │
│     Register services   │            │     Initialize       │
│     Add configuration   │            │     Open connections │
│                         │            │                      │
│  2. onBuild()           │            │  4. onStop()         │
│     Add middleware       │            │     Graceful shutdown│
│     Configure routes    │            │     Close connections│
│                         │            │                      │
└─────────────────────────┘            └──────────────────────┘
```

### Dependency Resolution

Plugins can declare dependencies on other plugins. The `PluginManager` performs **topological sorting** to ensure correct initialization order:

```
AuthPlugin (depends on: [])
     ↑
SwaggerPlugin (depends on: ['auth'])
     ↑
AdminPlugin (depends on: ['auth', 'swagger'])
```

Sorted execution order: `AuthPlugin` → `SwaggerPlugin` → `AdminPlugin`

### Plugin Interface

```typescript
interface IDotpressPlugin {
  name: string;
  dependencies?: string[];
  onRegister?(services: ServiceCollection): void;
  onBuild?(app: DotpressApplication): void;
  onStart?(): Promise<void>;
  onStop?(): Promise<void>;
}
```

---

## 9. CQRS Architecture (MediaTR)

### Command/Query Separation

```
┌───────────────────────────────────────────────────────────┐
│                      Mediator                              │
│                                                           │
│   send(command) ─────────────► CommandHandler → Response   │
│   send(query)   ─────────────► QueryHandler  → Response   │
│   publish(notification) ─────► NotificationHandler(s)     │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

### Pipeline Architecture

Commands and queries pass through a pipeline of behaviors before reaching their handler:

```
mediator.send(command)
         │
         ▼
┌──────────────────────┐
│  LoggingBehavior     │ ← Logs request/response
│    │                 │
│    ▼                 │
│  ValidationBehavior  │ ← Validates command data
│    │                 │
│    ▼                 │
│  PerformanceBehavior │ ← Measures execution time
│    │                 │
│    ▼                 │
│  CommandHandler      │ ← Actual business logic
│    │                 │
│    ▼                 │
│  (Response flows     │
│   back up the chain) │
└──────────────────────┘
```

### Notification Publish Strategies

| Strategy | Behavior |
|---|---|
| **Sequential** | Handlers execute one after another |
| **Parallel** | All handlers execute concurrently |
| **FireAndForget** | Dispatch without waiting for completion |
| **StopOnFirstError** | Stop executing remaining handlers on first error |

### Fluent Validation Architecture

The MediatR pipeline includes a FluentValidation-style system for validating requests before they reach handlers:

```
mediator.send(command)
         │
         ▼
┌─────────────────────────────┐
│    ValidationBehavior       │
│                             │
│  ValidatorRegistry          │
│    └─ getValidators(type)   │
│         │                   │
│         ▼                   │
│  AbstractValidator          │
│    ├─ ruleFor(x => x.prop) │
│    │    ├─ notEmpty()       │
│    │    ├─ emailAddress()   │
│    │    ├─ minLength(n)     │
│    │    └─ must(predicate)  │
│    ├─ When(cond, rules)     │
│    └─ validate(request)     │
│         │                   │
│         ▼                   │
│  ValidationFailure[]        │
│    ├─ [] → next()           │
│    └─ [failures] → throw   │
│       ValidationException   │
└─────────────────────────────┘
```

Key components:
- **`AbstractValidator<T>`** — Base class with fluent `ruleFor()` API
- **`RuleBuilder<T, P>`** — Fluent chain for property validation rules
- **`ValidatorRegistry`** — Maps request types to validator constructors
- **`ValidationBehavior`** — Pipeline behavior that runs validators before handlers
- **`ValidationException`** — Thrown when validation fails, with structured failure data

---

## 10. ORM Architecture (Entity Framework Pattern)

### Unit of Work Pattern

```
┌─────────────────────────────────────────────────┐
│                   DbContext                       │
│                                                  │
│  ┌──────────────┐  ┌──────────────┐             │
│  │ DbSet<User>  │  │DbSet<Product>│  ...        │
│  └──────┬───────┘  └──────┬───────┘             │
│         │                  │                     │
│         ▼                  ▼                     │
│  ┌─────────────────────────────────────────┐    │
│  │          Change Tracker                  │    │
│  │                                          │    │
│  │  Added:    [User{name:'John'}]          │    │
│  │  Modified: [Product{id:1, price:9.99}]  │    │
│  │  Removed:  [Product{id:2}]              │    │
│  └────────────────────┬────────────────────┘    │
│                       │                          │
│                       ▼ saveChanges()            │
│  ┌─────────────────────────────────────────┐    │
│  │      Batch SQL Execution                 │    │
│  │  INSERT INTO users ...                   │    │
│  │  UPDATE products SET price=9.99 ...      │    │
│  │  DELETE FROM products WHERE id=2 ...     │    │
│  └─────────────────────────────────────────┘    │
│                                                  │
│  ┌─────────────────────────────────────────┐    │
│  │      Transaction Support                 │    │
│  │  beginTransaction()                      │    │
│  │  commit() / rollback()                   │    │
│  └─────────────────────────────────────────┘    │
└─────────────────────────────────────────────────┘
                       │
                       ▼
              TypeORM / Database
```

### ModelBuilder (Fluent Configuration)

```
ModelBuilder
  .entity(User)
    .hasKey(u => u.id)
    .property(u => u.email)
      .isRequired()
      .hasMaxLength(255)
      .hasIndex()
    .property(u => u.name)
      .isRequired()
      .hasMaxLength(100)
  .entity(Order)
    .hasKey(o => o.id)
    .property(o => o.total)
      .isRequired()
```

### Entity Configuration Auto-Loading

The ORM plugin supports automatic discovery of `IEntityTypeConfiguration` implementations from a directory:

```
OrmPlugin.create({ configurationDir: './configs' })
     │
     ▼
┌─────────────────────────────────────┐
│  Directory Scanner                   │
│                                      │
│  1. Resolve absolute path            │
│  2. Scan files matching pattern      │
│     (*.configuration.ts/js)          │
│  3. Dynamic import() each file       │
│  4. Find exports with configure()    │
│     and objectClass() methods        │
│  5. Instantiate and apply to         │
│     ModelBuilder                     │
│                                      │
│  Options:                            │
│  - recursive: scan subdirs           │
│  - filePattern: custom regex         │
│  - exclude: skip files               │
└──────────────┬──────────────────────┘
               │
               ▼
         ModelBuilder.applyConfiguration()
```

### DbContext Auto-Registration

The ORM plugin can register a `DbContext` subclass in the DI container:

```
OrmPlugin({ dbContext: AppDbContext })
     │
     ▼
┌─────────────────────────────────────┐
│  DI Registration                     │
│                                      │
│  token: 'DbContext' (configurable)   │
│  lifetime: transient (default) or    │
│            scoped                    │
│  factory: () => new AppDbContext(ds) │
└─────────────────────────────────────┘
```

---

## 11. Event Sourcing Architecture

### Event Flow

```
                  Command
                     │
                     ▼
            ┌─────────────────┐
            │ AggregateRoot   │
            │                 │
            │  apply(event)   │─── Domain Event ───┐
            │  apply(event)   │─── Domain Event ───┤
            │  apply(event)   │─── Domain Event ───┤
            └─────────────────┘                    │
                                                    ▼
                                          ┌──────────────────┐
                                          │   Event Store     │
                                          │                   │
                                          │ Stream: order-1   │
                                          │  [0] OrderCreated │
                                          │  [1] ItemAdded    │
                                          │  [2] OrderShipped │
                                          └────────┬──────────┘
                                                   │
                                    ┌──────────────┼──────────────┐
                                    ▼              ▼              ▼
                           ┌──────────────┐ ┌───────────┐ ┌──────────────┐
                           │  Projection  │ │ Snapshot  │ │ Notification │
                           │   Engine     │ │  Store    │ │   Handlers   │
                           └──────────────┘ └───────────┘ └──────────────┘
```

### Aggregate Replay

When loading an aggregate:

```
1. Load snapshot (if exists) → Aggregate state at version N
2. Load events after version N from event store
3. Replay each event through aggregate's on{EventType} methods
4. Aggregate is now at current state
```

---

## 12. Error Handling Architecture

### ErrorOr<T> Railway Pattern

```
Operation Result
     │
     ├── Success Path ─────► ErrorOr.success(value)
     │                              │
     │                              ▼
     │                       .match(onSuccess, _)
     │                              │
     │                              ▼
     │                       OkResult(value)
     │                       → 200 { success: true, data: value }
     │
     └── Failure Path ─────► ErrorOr.failure(errors)
                                    │
                                    ▼
                             .match(_, onError)
                                    │
                                    ▼
                             Map error type to HTTP status + envelope:
                               Validation   → 400 { success: false, errors: [...] }
                               Unauthorized → 401 { success: false, error, message }
                               Forbidden    → 403 { success: false, error, message }
                               NotFound     → 404 { success: false, error, message }
                               Conflict     → 409 { success: false, error, message }
                               Failure      → 500 { success: false, error, message }
```

### Response Envelope

All action results produce a consistent response envelope:

```
Success responses:  { success: true, data: ... }
Error responses:    { success: false, error: 'ErrorType', message: '...' }
Validation errors:  { success: false, errors: [{ code, message }, ...] }
```

### ControllerBase Helpers

```
ControllerBase
  ├── ValidationProblem(errors: AppError[])  → BadRequest with mapped error array
  ├── HandleException(error: unknown)        → InternalServerError with message
  ├── executeResult(result: IActionResult)   → Execute result against current response
  ├── FromErrorOr<T>(result)                 → Auto-map ErrorOr to action result
  ├── CreatedFromErrorOr<T>(result, loc)     → Auto-map to CreatedResult or error
  └── Problem(error: AppError)               → Map single AppError to result
```

### AppError Type System

```
AppError
  ├── type: 'Validation'    ← Input validation failures
  ├── type: 'NotFound'      ← Resource does not exist
  ├── type: 'Conflict'      ← Duplicate or state conflict
  ├── type: 'Unauthorized'  ← Authentication/authorization failure
  ├── type: 'Forbidden'     ← Access denied
  └── type: 'Failure'       ← General server-side failure
```

---

## 13. Configuration Architecture

### Configuration Merge Order

```
┌─────────────────────────────────────┐
│        In-Memory Values             │ ← Highest priority (overrides all)
├─────────────────────────────────────┤
│     Environment Variables           │
├─────────────────────────────────────┤
│  appsettings.{environment}.json     │
├─────────────────────────────────────┤
│      appsettings.json               │ ← Lowest priority (base config)
└─────────────────────────────────────┘
```

### Deep Merge Strategy

Later sources merge deeply into earlier sources:

```json
// appsettings.json
{ "db": { "host": "localhost", "port": 5432 } }

// appsettings.production.json
{ "db": { "host": "prod-db.example.com" } }

// Result
{ "db": { "host": "prod-db.example.com", "port": 5432 } }
```

### Variable Substitution

```
"${DATABASE_URL}" → process.env.DATABASE_URL
```

---

## 14. Package Dependency Graph

```
@dotpress/core (foundation — no Dotpress deps)
     │
     ├── @dotpress/adapter-express   (depends on: core)
     ├── @dotpress/adapter-fastify   (depends on: core)
     ├── @dotpress/adapter-node      (depends on: core)
     ├── @dotpress/mediatr           (depends on: core)
     ├── @dotpress/orm               (depends on: core)
     ├── @dotpress/auth              (depends on: core)
     ├── @dotpress/event-sourcing    (depends on: core)
     ├── @dotpress/jobs              (depends on: core)
     ├── @dotpress/swagger           (depends on: core)
     ├── @dotpress/websockets        (depends on: core)
     ├── @dotpress/testing           (depends on: core)
     └── @dotpress/cli               (depends on: core)
```

All packages depend only on `@dotpress/core`. There are no cross-dependencies between feature packages, ensuring they remain independently installable.

---

## 15. Key Design Decisions

### 1. Plugin-First Architecture

**Decision:** All features beyond DI, routing, and MVC are delivered as opt-in plugins.

**Rationale:** Keeps the core package small, avoids forcing unused dependencies, and allows third-party extensions.

### 2. HTTP Adapter Abstraction

**Decision:** The framework never imports Express, Fastify, or Node.js HTTP directly.

**Rationale:** Decouples business logic from HTTP implementation, enables seamless server swapping, and simplifies testing.

### 3. Decorator-Driven Metadata

**Decision:** Use TypeScript decorators + `reflect-metadata` for controller discovery, DI, and route registration.

**Rationale:** Reduces boilerplate, enables convention-based discovery, and provides a familiar developer experience (similar to NestJS, Angular, .NET).

### 4. ErrorOr<T> over Exceptions

**Decision:** Use the `ErrorOr` discriminated union for expected errors; reserve exceptions for truly exceptional situations.

**Rationale:** Makes error paths explicit, prevents unhandled promise rejections, and enables type-safe error handling without try/catch noise.

### 5. Scoped DI per Request

**Decision:** Every HTTP request gets its own DI scope, and the scope is disposed after the response.

**Rationale:** Ensures services like `DbContext` are isolated per request, preventing cross-request data leaks and enabling transaction-per-request patterns.

### 6. Trie-Based Router

**Decision:** Use a trie instead of a linear route list.

**Rationale:** O(path-segment-count) lookup performance regardless of how many routes are registered. Prevents duplicate routes at registration time.

### 7. Monorepo with Independent Packages

**Decision:** Organize as a pnpm workspace monorepo with independently publishable packages.

**Rationale:** Enables tree-shaking (users only install what they need), simplifies development (shared tooling), and allows independent versioning.

### 8. Dual ESM/CJS Output

**Decision:** Every package ships both ESM and CJS builds.

**Rationale:** Maximizes compatibility across the Node.js ecosystem — ESM for modern projects, CJS for legacy consumers.

### 9. TypeORM as ORM Foundation

**Decision:** Build the DbContext abstraction on top of TypeORM rather than building a custom query engine.

**Rationale:** TypeORM provides mature database driver support, migrations, and query building. The DbContext layer adds a familiar EF Core API on top.

### 10. Zero Dependencies in Core

**Decision:** `@dotpress/core` has only `reflect-metadata` as a peer dependency — no runtime dependencies.

**Rationale:** Minimizes supply chain risk, reduces install size, and ensures the core is stable and lightweight.

---

*Dotpress Framework — Architecture Documentation v0.1.0*
*Copyright 2529labs*
