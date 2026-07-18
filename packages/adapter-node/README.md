# @dotpress/adapter-node

Native Node.js HTTP adapter for the Dotpress framework. Zero external dependencies -- uses the built-in `node:http` module.

## Installation

```bash
npm install @dotpress/core @dotpress/adapter-node
```

## Usage

```typescript
import { DotpressApplication } from '@dotpress/core';
import { nodeAdapter } from '@dotpress/adapter-node';

const builder = DotpressApplication.createBuilder();
builder.useHttpAdapter(nodeAdapter());

const app = await builder.build();
app.mapGet('/hello', async (context) => {
  context.response.json({ message: 'Hello!' });
});
await app.run(3000);
```

Ideal for lightweight services, serverless functions, or environments where minimizing dependencies is important.

## License

MIT
