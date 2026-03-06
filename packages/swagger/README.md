# @dotpress/swagger

OpenAPI/Swagger documentation plugin for Dotpress. Auto-generates API documentation from controllers and route definitions.

## Installation

```bash
npm install @dotpress/swagger @dotpress/core
```

## Usage

```typescript
import { swagger } from '@dotpress/swagger';

builder.use(swagger({
  title: 'My API',
  version: '1.0.0',
  description: 'My Dotpress application',
}));
```

After starting the server, visit:
- **Swagger UI:** `http://localhost:3000/swagger`
- **OpenAPI JSON:** `http://localhost:3000/swagger/json`

The plugin automatically discovers all registered controllers and inline routes to generate the OpenAPI specification.

## License

MIT
