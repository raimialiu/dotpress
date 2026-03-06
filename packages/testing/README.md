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
  let server: TestServer;

  beforeAll(async () => {
    server = await TestServer.create((builder) => {
      builder.services.addSingleton(UserServiceToken, MockUserService);
    });
  });

  afterAll(() => server.close());

  it('GET /users returns 200', async () => {
    const res = await server.get('/users');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: [] });
  });

  it('POST /users creates a user', async () => {
    const res = await server.post('/users', {
      body: { name: 'Alice', email: 'alice@example.com' },
    });
    expect(res.status).toBe(201);
  });
});
```

## License

MIT
