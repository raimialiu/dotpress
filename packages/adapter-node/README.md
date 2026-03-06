# @dotpress/adapter-node

Native Node.js HTTP adapter for the Dotpress framework. Zero external dependencies -- uses the built-in `node:http` module.

## Installation

```bash
npm install @dotpress/core @dotpress/adapter-node
```

## Usage

```typescript
import { WebAppBuilder } from '@dotpress/core';
import { NodeAdapter } from '@dotpress/adapter-node';

const builder = new WebAppBuilder({
  adapter: new NodeAdapter(),
});

const app = builder.build();
app.mapGet('/hello', () => ({ message: 'Hello!' }));
app.run(3000);
```

Ideal for lightweight services, serverless functions, or environments where minimizing dependencies is important.

## License

MIT
