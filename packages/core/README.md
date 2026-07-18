# @dotpress/core

Core framework for Dotpress -- dependency injection, HTTP abstraction, routing, MVC controllers, middleware, action filters, and plugin system.

## Installation

```bash
npm install @dotpress/core
# Plus an HTTP adapter:
npm install @dotpress/adapter-express express
```

## Usage

```typescript
import { DotpressApplication } from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';

const builder = DotpressApplication.createBuilder();
builder.useHttpAdapter(expressAdapter());

// Register services
builder.services.addSingleton(MyServiceToken, MyService);

// Register plugins
builder.use(myPlugin());

const app = await builder.build();

// Inline routes
app.mapGet('/health', async (context) => {
  context.response.json({ status: 'ok' });
});

// Run
await app.run(3000);
```

### Controllers

```typescript
import { Controller, Get, Post, FromBody, FromRoute, FromServices } from '@dotpress/core';

@Controller('/users')
class UserController {
  @Get('/')
  getAll(@FromServices(UserServiceToken) svc: UserService) {
    return svc.findAll();
  }

  @Post('/')
  create(
    @FromBody() body: CreateUserDto,
    @FromServices(UserServiceToken) svc: UserService,
  ) {
    return svc.create(body);
  }
}

// Import decorated controllers before mapping them.
const app = await builder.build();
app.mapControllers();
```

### Dependency Injection

```typescript
// Lifetimes: Singleton, Scoped, Transient
builder.services.addSingleton(DbToken, DatabaseService);
builder.services.addScoped(RequestContextToken, RequestContext);
builder.services.addTransient(LoggerToken, Logger);
```

### Plugins

```typescript
import type { IDotpressPlugin } from '@dotpress/core';

function myPlugin(): IDotpressPlugin {
  return {
    name: 'my-plugin',
    version: '1.0.0',
    onRegister(context) { /* configure context.services */ },
    onBuild(context) { /* configure context.adapter */ },
    onStart(context) { /* start background tasks */ },
    onStop() { /* cleanup */ },
  };
}
```

## Requirements

- Node.js 18+
- TypeScript 5.4+
- `reflect-metadata` (peer dependency)

## License

MIT
