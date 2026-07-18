# Dotpress

A modern, TypeScript-first backend framework for Node.js, inspired by ASP.NET Core.

Dotpress brings enterprise-grade patterns -- dependency injection, MVC controllers, CQRS, event sourcing, and plugin-based extensibility -- into the Node.js ecosystem with full type safety.

## Packages

| Package | Description |
|---|---|
| [`@dotpress/core`](./packages/core) | DI container, HTTP abstraction, routing, MVC controllers, plugins |
| [`@dotpress/adapter-express`](./packages/adapter-express) | Express HTTP adapter |
| [`@dotpress/adapter-fastify`](./packages/adapter-fastify) | Fastify HTTP adapter |
| [`@dotpress/adapter-node`](./packages/adapter-node) | Native Node.js HTTP adapter |
| [`@dotpress/validation`](./packages/validation) | Standalone fluent validation (FluentValidation-style) |
| [`@dotpress/mediatr`](./packages/mediatr) | CQRS mediator -- commands, queries, notifications, pipeline behaviors |
| [`@dotpress/auth`](./packages/auth) | JWT authentication and authorization |
| [`@dotpress/orm`](./packages/orm) | Entity Framework Core-style ORM built on TypeORM |
| [`@dotpress/swagger`](./packages/swagger) | OpenAPI/Swagger documentation |
| [`@dotpress/websockets`](./packages/websockets) | WebSocket support |
| [`@dotpress/jobs`](./packages/jobs) | Temporal-inspired background job processing |
| [`@dotpress/event-sourcing`](./packages/event-sourcing) | Event sourcing with aggregates, projections, and snapshots |
| [`@dotpress/testing`](./packages/testing) | Test utilities and test server |
| [`@dotpress/cli`](./packages/cli) | In-monorepo CLI scaffolding tool |

## Quick Start

```bash
# Install core + an HTTP adapter
npm install @dotpress/core @dotpress/adapter-express express

# Install optional packages as needed
npm install @dotpress/mediatr @dotpress/validation @dotpress/auth
```

```typescript
import { DotpressApplication } from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';

const builder = DotpressApplication.createBuilder();
builder.useHttpAdapter(expressAdapter());

const app = await builder.build();

app.mapGet('/hello', async (context) => {
  context.response.json({ message: 'Hello, Dotpress!' });
});

await app.run(3000);
```

## Features

### Dependency Injection

Full DI container with singleton, scoped, and transient lifetimes:

```typescript
builder.services.addSingleton(DatabaseToken, DatabaseService);
builder.services.addScoped(UserServiceToken, UserService);
```

### MVC Controllers

Decorator-driven controllers with parameter binding:

```typescript
@Controller('/users')
class UserController {
  @Get('/:id')
  getUser(@FromRoute('id') id: string, @FromServices(UserServiceToken) svc: UserService) {
    return svc.findById(id);
  }
}
```

### CQRS with MediatR

Command/Query Responsibility Segregation with pipeline behaviors:

```typescript
const result = await mediator.send(new CreateUserCommand('Alice', 'alice@example.com'));
await mediator.publish(new UserCreatedNotification(result.id));
```

### Fluent Validation

FluentValidation-style validators with 25+ built-in rules:

```typescript
class CreateUserValidator extends AbstractValidator<CreateUserRequest> {
  constructor() {
    super();
    this.ruleFor(x => x.name).notEmpty().maxLength(100);
    this.ruleFor(x => x.email).notEmpty().emailAddress();
    this.ruleFor(x => x.age).greaterThanOrEqualTo(18);
  }
}
```

### Plugin System

Composable, opt-in architecture:

```typescript
builder.use(swagger({ title: 'My API', version: '1.0.0' }));
builder.use(auth());
builder.use(orm({ type: 'postgres', database: 'mydb', entities: [User] }));
```

## Requirements

- Node.js 18+
- TypeScript 5.4+

## Development

```bash
# Clone and install
git clone https://github.com/2529labs/dotpress.git
cd dotpress
pnpm install

# Build all packages
pnpm build

# Run all tests
pnpm test
```

This is a monorepo managed with [pnpm workspaces](https://pnpm.io/workspaces) and [Turborepo](https://turbo.build/).

## CLI

For project scaffolding and code generation, install the standalone CLI:

```bash
npm install -g dotpress-cli
dotpress new my-api
```

See [dotpress-cli](https://github.com/2529labs/dotpress-cli) for full documentation.

## License

MIT
