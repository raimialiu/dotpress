# @dotpress/adapter-fastify

Fastify HTTP adapter for the Dotpress framework. Connects Dotpress to Fastify v5 for high-performance HTTP handling.

## Installation

```bash
npm install @dotpress/core @dotpress/adapter-fastify fastify
```

## Usage

```typescript
import { DotpressApplication } from '@dotpress/core';
import { fastifyAdapter } from '@dotpress/adapter-fastify';

const adapter = fastifyAdapter();
const builder = DotpressApplication.createBuilder();
builder.useHttpAdapter(adapter);

const app = await builder.build();
app.mapGet('/hello', async (context) => {
  context.response.json({ message: 'Hello!' });
});
await app.run(3000);
```

### Access the Underlying Fastify Instance

```typescript
const fastify = adapter.getUnderlyingServer();

// Use Fastify plugins directly
await fastify.register(fastifyCors);
```

## Peer Dependencies

- `fastify` ^5.0.0

## License

MIT
