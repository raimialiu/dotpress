# @dotpress/adapter-express

Express HTTP adapter for the Dotpress framework. Connects Dotpress to Express v4/v5 for HTTP handling.

## Installation

```bash
npm install @dotpress/core @dotpress/adapter-express express
```

## Usage

```typescript
import { WebAppBuilder } from '@dotpress/core';
import { ExpressAdapter } from '@dotpress/adapter-express';

const builder = new WebAppBuilder({
  adapter: new ExpressAdapter(),
});

const app = builder.build();
app.mapGet('/hello', () => ({ message: 'Hello!' }));
app.run(3000);
```

### Access the Underlying Express App

```typescript
const adapter = new ExpressAdapter();
const expressApp = adapter.getUnderlyingApp();

// Use Express middleware directly
expressApp.use(cors());
expressApp.use(helmet());
```

## Peer Dependencies

- `express` ^4.0.0 or ^5.0.0

## License

MIT
