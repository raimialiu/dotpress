# @dotpress/testing

Test utilities for Dotpress applications. Provides a test server, mock helpers, and integration testing support.

## Installation

```bash
npm install --save-dev @dotpress/testing
```

## Usage

```typescript
import { TestServer } from '@dotpress/testing';

describe('UserController', () => {
  const server = new TestServer()
    .route('GET', '/users', async (context) => {
      context.response.json({ data: [] });
    })
    .route('POST', '/users', async (context) => {
      context.response.status(201).json(context.request.body);
    });

  it('GET /users returns 200', async () => {
    const res = await server.get('/users');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ data: [] });
  });

  it('POST /users creates a user', async () => {
    const res = await server.post('/users', {
      name: 'Alice',
      email: 'alice@example.com',
    });
    expect(res.statusCode).toBe(201);
  });
});
```

## License

MIT
