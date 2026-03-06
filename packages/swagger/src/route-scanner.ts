import type { OpenApiOperation, OpenApiParameter } from './openapi-builder.js';

export interface RouteInfo {
  method: string;
  path: string;
  controllerName: string;
  actionName: string;
  parameters?: { name: string; source: 'body' | 'route' | 'query' | 'header'; type?: string }[];
}

export function routeToOperation(route: RouteInfo): OpenApiOperation {
  const parameters: OpenApiParameter[] = [];

  // Extract path params from the path pattern
  const pathParams = route.path.match(/:(\w+)/g);
  if (pathParams) {
    for (const param of pathParams) {
      parameters.push({
        name: param.slice(1),
        in: 'path',
        required: true,
        schema: { type: 'string' },
      });
    }
  }

  // Add query/header params
  if (route.parameters) {
    for (const p of route.parameters) {
      if (p.source === 'query') {
        parameters.push({ name: p.name, in: 'query', schema: { type: p.type || 'string' } });
      } else if (p.source === 'header') {
        parameters.push({ name: p.name, in: 'header', schema: { type: p.type || 'string' } });
      }
    }
  }

  const operation: OpenApiOperation = {
    tags: [route.controllerName.replace('Controller', '')],
    summary: `${route.actionName}`,
    responses: {
      '200': { description: 'Success' },
    },
  };

  if (parameters.length > 0) {
    operation.parameters = parameters;
  }

  // Add request body for POST/PUT/PATCH
  if (['post', 'put', 'patch'].includes(route.method.toLowerCase())) {
    const hasBody = route.parameters?.some((p) => p.source === 'body');
    if (hasBody) {
      operation.requestBody = {
        required: true,
        content: { 'application/json': { schema: { type: 'object' } } },
      };
    }
  }

  return operation;
}
