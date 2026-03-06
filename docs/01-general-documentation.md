# Dotpress Framework — General Documentation

**Version:** 0.1.0
**Organization:** 2529labs
**Last Updated:** March 2026

---

## Table of Contents

1. [Introduction](#introduction)
2. [Overview](#overview)
3. [Technology Stack](#technology-stack)
4. [Project Structure](#project-structure)
5. [Packages Reference](#packages-reference)
6. [Core Concepts](#core-concepts)
7. [Configuration](#configuration)
8. [Build & Deployment](#build--deployment)
9. [Testing](#testing)
10. [Glossary](#glossary)

---

## 1. Introduction

**Dotpress** is a modern, TypeScript-first backend framework for Node.js, heavily inspired by Microsoft's ASP.NET Core and Entity Framework Core. It brings enterprise-grade patterns — dependency injection, MVC, CQRS, event sourcing, and plugin-based extensibility — into the Node.js ecosystem with full type safety.

Dotpress is designed for developers who want:

- A structured, opinionated approach to building server-side applications
- Familiar patterns from the .NET ecosystem, adapted for TypeScript
- A composable, plugin-based architecture where every feature is opt-in
- Full type safety from route definitions to database queries

---

## 2. Overview

### What Dotpress Provides

| Capability | Description |
|---|---|
| **HTTP Abstraction** | Adapter-based HTTP layer supporting Express, Fastify, and native Node.js |
| **Dependency Injection** | Full DI container with singleton, scoped, and transient lifetimes |
| **MVC Controllers** | Decorator-driven controllers with parameter binding |
| **CQRS (MediaTR)** | Command/Query Responsibility Segregation with pipeline behaviors |
| **ORM** | Entity Framework Core-style ORM built on TypeORM |
| **Authentication** | JWT-based auth with claims, roles, and permissions |
| **Event Sourcing** | Aggregate roots, event stores, projections, and snapshots |
| **Background Jobs** | Temporal-inspired job runner with cron scheduling |
| **WebSockets** | Real-time communication via ws library |
| **OpenAPI/Swagger** | Automatic API documentation generation |
| **CLI** | Code generation and scaffolding tool |
| **Testing** | Built-in test server and mock utilities |

---

## 3. Technology Stack

### Core Technologies

| Technology | Role | Version |
|---|---|---|
| **TypeScript** | Language | 5.7+ |
| **Node.js** | Runtime | ES2022+ target |
| **pnpm** | Package Manager | 9.15.0 |
| **Turbo** | Monorepo Orchestrator | 2.3.0+ |
| **tsup** | Bundler | ESM + CJS dual output |
| **Vitest** | Test Framework | 2.1.0+ |
| **reflect-metadata** | Decorator Metadata | Runtime reflection |

### Optional Peer Dependencies

| Dependency | Purpose |
|---|---|
| **Express** (v4/v5) | HTTP adapter |
| **Fastify** (v5+) | HTTP adapter |
| **TypeORM** (0.3.0+) | Database ORM |
| **ws** | WebSocket server |
| **jsonwebtoken** | JWT token handling |

---

## 4. Project Structure

```
dotpress/
├── packages/
│   ├── core/                 # Core framework — DI, HTTP, routing, MVC, plugins
│   │   └── src/
│   │       ├── di/           # Dependency Injection container
│   │       ├── http/         # HTTP abstraction & middleware pipeline
│   │       ├── routing/      # Trie-based router
│   │       ├── mvc/          # Controllers, decorators, action results
│   │       ├── filters/      # Action filter pipeline
│   │       ├── plugins/      # Plugin manager & lifecycle
│   │       ├── configuration/ # Configuration builder
│   │       ├── errors/       # ErrorOr<T>, AppError types
│   │       └── __tests__/    # Unit tests
│   │
│   ├── adapter-express/      # Express.js HTTP adapter
│   ├── adapter-fastify/      # Fastify HTTP adapter
│   ├── adapter-node/         # Native Node.js HTTP adapter
│   ├── mediatr/              # CQRS — Commands, Queries, Notifications
│   ├── orm/                  # DbContext, DbSet, ModelBuilder
│   ├── auth/                 # JWT auth, claims, authorization filters
│   ├── event-sourcing/       # Aggregate roots, event store, projections
│   ├── jobs/                 # Background job runner & scheduler
│   ├── swagger/              # OpenAPI spec generation
│   ├── websockets/           # WebSocket gateway & connection manager
│   ├── testing/              # TestServer, MockServiceCollection
│   └── cli/                  # `dotpress` CLI tool
│
├── turbo.json                # Turbo task definitions
├── pnpm-workspace.yaml       # Workspace configuration
├── tsconfig.base.json        # Shared TypeScript configuration
├── vitest.workspace.ts       # Multi-package test workspace
└── package.json              # Root scripts & devDependencies
```

---

## 5. Packages Reference

### @dotpress/core

The foundational package. Provides the application host, DI container, HTTP abstraction, routing, MVC, filter pipeline, plugin system, configuration, and error handling. Every other package depends on this.

**Key exports:** `DotpressApplication`, `DotpressApplicationBuilder`, `ServiceCollection`, `ServiceProvider`, `HttpContext`, `Controller`, `Get`, `Post`, `Put`, `Delete`, `Patch`, `FromBody`, `FromRoute`, `FromQuery`, `FromHeader`, `FromServices`, `InjectionToken`, `ErrorOr`, `AppError`

### @dotpress/adapter-express

Adapts Express.js (v4 or v5) to the Dotpress HTTP abstraction layer.

**Key exports:** `ExpressHttpAdapter`, `expressAdapter()`

### @dotpress/adapter-fastify

Adapts Fastify (v5+) to the Dotpress HTTP abstraction layer.

**Key exports:** `FastifyHttpAdapter`, `fastifyAdapter()`

### @dotpress/adapter-node

Provides a native Node.js HTTP/1.1 server adapter with zero external dependencies.

### @dotpress/mediatr

CQRS implementation inspired by MediatR. Provides commands, queries, notifications, and a pipeline behavior system for cross-cutting concerns.

**Key exports:** `Mediator`, `Command`, `Query`, `Notification`, `ICommandHandler`, `IQueryHandler`, `INotificationHandler`, `IPipelineBehavior`

### @dotpress/orm

Entity Framework Core-inspired ORM wrapper around TypeORM. Provides DbContext for unit-of-work, DbSet for entity collections, and ModelBuilder for fluent configuration.

**Key exports:** `DbContext`, `DbSet`, `ModelBuilder`

### @dotpress/auth

JWT-based authentication and authorization system. Provides claims-based identity, authorization filters, and permission decorators.

**Key exports:** `AuthPlugin`, `ClaimsPrincipal`, `@Authorize`, `@AllowAnonymous`, `@RequirePermission`

### @dotpress/event-sourcing

Full event sourcing implementation with aggregate roots, domain events, event store persistence, snapshot support, and projection engine.

**Key exports:** `AggregateRoot`, `DomainEvent`, `AggregateRepository`, `EventStore`, `SnapshotStore`, `ProjectionEngine`

### @dotpress/jobs

Background job system inspired by Temporal. Supports one-off and recurring jobs with cron scheduling, retry policies, and pluggable job stores.

**Key exports:** `JobRunner`, `Scheduler`, `parseCron`

### @dotpress/swagger

OpenAPI 3.0 specification generator. Introspects routes and metadata to produce Swagger documentation with optional Swagger UI.

**Key exports:** `SwaggerPlugin`, `OpenApiBuilder`

### @dotpress/websockets

WebSocket support built on the `ws` library. Provides a gateway pattern for organizing WebSocket handlers and a connection manager for broadcast/unicast.

**Key exports:** `WebSocketGateway`, `ConnectionManager`

### @dotpress/testing

Test utilities for integration and unit testing. Provides a test server that boots the full application stack in-memory and mock service collections for isolated unit tests.

**Key exports:** `TestServer`, `MockServiceCollection`

### @dotpress/cli

Command-line scaffolding tool for generating projects, controllers, services, and other boilerplate.

**Command:** `dotpress`

---

## 6. Core Concepts

### 6.1 Application Host

The application host is the entry point. It follows a builder pattern:

```typescript
const builder = DotpressApplication.createBuilder();
// Configure services, plugins, middleware
const app = builder.build();
await app.start(3000);
```

### 6.2 Dependency Injection

Three service lifetimes are supported:

- **Singleton** — One instance for the entire application
- **Scoped** — One instance per HTTP request (or per scope)
- **Transient** — New instance every time it is resolved

Services are registered on the `ServiceCollection` and resolved from the `ServiceProvider`.

### 6.3 HTTP Pipeline

Every HTTP request flows through:

1. **Middleware pipeline** — Global middleware (logging, CORS, auth, etc.)
2. **Router** — Trie-based route matching
3. **Filter pipeline** — Before/after action filters
4. **Controller action** — The actual handler method
5. **Action result** — Serialized to the HTTP response

### 6.4 Error Handling

Dotpress uses the **ErrorOr** pattern for functional error handling:

- `ErrorOr.success(value)` — wraps a successful result
- `ErrorOr.failure(errors)` — wraps one or more `AppError` instances
- `.match(onSuccess, onError)` — safely unwraps the result

### 6.5 Plugin System

All features beyond core are delivered as plugins. Plugins implement `IDotpressPlugin` with lifecycle hooks: `onRegister`, `onBuild`, `onStart`, `onStop`. The plugin manager resolves dependencies and orchestrates execution order.

---

## 7. Configuration

### Configuration Sources (in merge order)

1. **JSON files** — `appsettings.json`, `appsettings.{env}.json`
2. **Environment variables** — with optional prefix stripping
3. **In-memory values** — programmatic overrides

### Variable Substitution

Configuration values can reference environment variables:

```json
{
  "database": {
    "connectionString": "${DATABASE_URL}"
  }
}
```

---

## 8. Build & Deployment

### Scripts

| Command | Description |
|---|---|
| `pnpm run dev` | Watch mode for all packages |
| `pnpm run build` | Production build (ESM + CJS + .d.ts) |
| `pnpm run test` | Run all tests |
| `pnpm run test:watch` | Watch mode tests |
| `pnpm run lint` | Lint all packages |
| `pnpm run clean` | Remove all build artifacts |

### Build Output

Each package produces:

- **ESM** — `.js` files (default)
- **CJS** — `.cjs` files (for CommonJS consumers)
- **Type Declarations** — `.d.ts` files
- **Source Maps** — `.map` files

### TypeScript Configuration

- **Target:** ES2022
- **Module:** ESNext
- **Strict mode:** Enabled
- **Decorators:** Enabled (`experimentalDecorators` + `emitDecoratorMetadata`)

---

## 9. Testing

### Framework: Vitest

Tests are co-located with source code in `__tests__/` directories.

### Test Types

- **Unit tests** — Isolated component testing with `MockServiceCollection`
- **Integration tests** — Full pipeline testing with `TestServer`

### Running Tests

```bash
pnpm run test              # All packages
pnpm --filter @dotpress/core test   # Single package
pnpm run test:watch        # Watch mode
```

---

## 10. Glossary

| Term | Definition |
|---|---|
| **Action** | A controller method that handles an HTTP request |
| **Action Result** | A typed object representing an HTTP response (e.g., `OkResult`, `NotFoundResult`) |
| **Adapter** | An implementation of `IHttpAdapter` for a specific HTTP server library |
| **Aggregate Root** | The root entity of an event-sourced aggregate |
| **Behavior** | A pipeline stage in MediaTR that wraps command/query execution |
| **Claim** | A key-value pair representing a user attribute (e.g., role, email) |
| **DbContext** | Unit-of-work class managing entity change tracking and persistence |
| **DbSet** | A typed collection for querying and modifying entities of a given type |
| **ErrorOr** | A discriminated union type representing either a success value or errors |
| **Filter** | Middleware that runs before/after controller actions |
| **HttpContext** | Object encapsulating the HTTP request, response, and scoped services |
| **InjectionToken** | A typed key for registering and resolving DI services |
| **Middleware** | A function in the request pipeline that can process or short-circuit requests |
| **Plugin** | A self-contained feature module with lifecycle hooks |
| **Projection** | A read model rebuilt from an event stream |
| **Scope** | A DI lifetime boundary, typically per HTTP request |
| **Snapshot** | A serialized aggregate state used to optimize event replay |

---

*Dotpress Framework — General Documentation v0.1.0*
*Copyright 2529labs*
