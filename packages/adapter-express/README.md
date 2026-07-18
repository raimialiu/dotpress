# @dotpress/adapter-express

Express HTTP adapter for the Dotpress framework. Connects Dotpress to Express v4/v5 for HTTP handling.

## Installation

```bash
npm install @dotpress/core @dotpress/adapter-express express
```

## Usage

```typescript
import { DotpressApplication } from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';

const adapter = expressAdapter();
const builder = DotpressApplication.createBuilder();
builder.useHttpAdapter(adapter);

const app = await builder.build();
app.mapGet('/hello', async (context) => {
  context.response.json({ message: 'Hello!' });
});
await app.run(3000);
```

### Access the Underlying Express App

```typescript
const expressApp = adapter.getUnderlyingServer();

// The underlying Node HTTP server is available after app.run().
expressApp?.on('connection', (socket) => {
  // Configure low-level server behavior if needed.
});
```

Use Dotpress middleware through the framework's HTTP adapter. The adapter exposes
the underlying Node HTTP server, not the private Express application instance.

## Peer Dependencies

- `express` ^4.0.0 or ^5.0.0

## License

MIT
