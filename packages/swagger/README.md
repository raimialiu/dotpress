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
- **Swagger UI:** `http://localhost:3000/docs`
- **OpenAPI JSON:** `http://localhost:3000/docs/openapi.json`

The paths can be customized with the `path` and `specPath` options. The current
plugin serves the OpenAPI document and Swagger UI; it does not yet infer
operations from registered controllers automatically.

## License

MIT
