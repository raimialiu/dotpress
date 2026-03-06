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
import { WebAppBuilder } from '@dotpress/core';
import { ExpressAdapter } from '@dotpress/adapter-express';

const builder = new WebAppBuilder({
  adapter: new ExpressAdapter(),
});

// Register services
builder.services.addSingleton(MyServiceToken, MyService);

// Register plugins
builder.use(myPlugin());

const app = builder.build();

// Inline routes
app.mapGet('/health', () => ({ status: 'ok' }));

// Run
app.run(3000);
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
  create(@FromBody() body: CreateUserDto) {
    return svc.create(body);
  }
}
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
import type { DotpressPlugin } from '@dotpress/core';

function myPlugin(): DotpressPlugin {
  return {
    name: 'my-plugin',
    onRegister(builder) { /* configure services */ },
    onBuild(app) { /* configure routes */ },
    onStart(app) { /* start background tasks */ },
    onStop(app) { /* cleanup */ },
  };
}
```

## Requirements

- Node.js 18+
- TypeScript 5.4+
- `reflect-metadata` (peer dependency)

## License

MIT
