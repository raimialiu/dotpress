# @dotpress/auth

JWT authentication and authorization plugin for Dotpress. Supports claims-based identity, role and permission checks, and decorator-driven authorization.

## Installation

```bash
npm install @dotpress/auth @dotpress/core
```

## Usage

```typescript
import { auth } from '@dotpress/auth';

builder.use(auth({
  secret: process.env.JWT_SECRET,
  expiresIn: '1h',
}));
```

### Protecting Controllers

```typescript
import { Controller, Get } from '@dotpress/core';
import { Authorize, AllowAnonymous } from '@dotpress/auth';

@Controller('/admin')
@Authorize({ roles: ['admin'] })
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

### Claims Principal

```typescript
@Get('/profile')
getProfile(@FromServices(ClaimsPrincipalToken) user: ClaimsPrincipal) {
  return {
    id: user.findFirst('sub'),
    email: user.findFirst('email'),
    roles: user.findAll('role'),
  };
}
```

## Peer Dependencies

- `reflect-metadata` ^0.2.0

## License

MIT
