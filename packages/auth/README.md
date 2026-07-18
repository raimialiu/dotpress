# @dotpress/auth

JWT authentication and authorization plugin for Dotpress. Supports claims-based identity, role and permission checks, and decorator-driven authorization.

## Installation

```bash
npm install @dotpress/auth @dotpress/core
```

## Usage

```typescript
import { auth } from '@dotpress/auth';

// Reads a Bearer token from the Authorization header by default.
builder.use(auth({
  // Optional: headerName: 'x-access-token',
  // Optional: scheme: 'bearer',
}));
```

### Protecting Controllers

```typescript
import { Controller, Get } from '@dotpress/core';
import { Authorize, AllowAnonymous } from '@dotpress/auth';

@Controller('/admin')
@Authorize('admin')
class AdminController {
  @Get('/dashboard')
  dashboard() {
    return { data: 'admin-only' };
  }

  @Get('/public')
  @AllowAnonymous()
  publicRoute() {
    return { data: 'anyone can see this' };
  }
}
```

The decorators attach authorization metadata. Use `authorizeFilter` in your
application's authorization integration to enforce that metadata.

### Claims Principal

```typescript
import { getUser } from '@dotpress/auth';

app.mapGet('/profile', async (context) => {
  const user = getUser(context);
  context.response.json({
    id: user?.findFirst('sub'),
    email: user?.findFirst('email'),
    roles: user?.findAll('role') ?? [],
  });
});
```

The current package parses JWT payloads; token signature verification must be
performed by your application or an upstream authentication layer.

## Peer Dependencies

- `reflect-metadata` ^0.2.0

## License

MIT
