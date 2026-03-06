# @dotpress/adapter-fastify

Fastify HTTP adapter for the Dotpress framework. Connects Dotpress to Fastify v5 for high-performance HTTP handling.

## Installation

```bash
npm install @dotpress/core @dotpress/adapter-fastify fastify
```

## Usage

```typescript
import { WebAppBuilder } from '@dotpress/core';
import { FastifyAdapter } from '@dotpress/adapter-fastify';

const builder = new WebAppBuilder({
  adapter: new FastifyAdapter(),
});

const app = builder.build();
app.mapGet('/hello', () => ({ message: 'Hello!' }));
app.run(3000);
```

### Access the Underlying Fastify Instance

```typescript
const adapter = new FastifyAdapter();
const fastify = adapter.getUnderlyingApp();

// Use Fastify plugins directly
fastify.register(fastifyCors);
```

## Peer Dependencies

- `fastify` ^5.0.0

## License

MIT
