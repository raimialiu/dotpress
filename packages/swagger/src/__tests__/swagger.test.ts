import { describe, it, expect } from 'vitest';
import { OpenApiBuilder } from '../openapi-builder.js';
import { routeToOperation } from '../route-scanner.js';

describe('OpenApiBuilder', () => {
  it('should build an OpenAPI document', () => {
    const builder = new OpenApiBuilder({
      title: 'Test API',
      version: '1.0.0',
      description: 'A test API',
    });

    builder.addPath('/users', 'get', {
      tags: ['Users'],
      summary: 'List users',
      responses: { '200': { description: 'Success' } },
    });

    builder.addPath('/users', 'post', {
      tags: ['Users'],
      summary: 'Create user',
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { type: 'object' } } },
      },
      responses: { '201': { description: 'Created' } },
    });

    const doc = builder.build();
    expect(doc.openapi).toBe('3.0.3');
    expect(doc.info.title).toBe('Test API');
    expect(doc.paths['/users']).toBeDefined();
    expect(doc.paths['/users'].get?.summary).toBe('List users');
    expect(doc.paths['/users'].post?.summary).toBe('Create user');
  });

  it('should add schemas', () => {
    const builder = new OpenApiBuilder({ title: 'Test', version: '1.0' });
    builder.addSchema('User', {
      type: 'object',
      properties: { id: { type: 'string' }, name: { type: 'string' } },
    });

    const doc = builder.build();
    expect(doc.components?.schemas?.User).toBeDefined();
  });
});

describe('routeToOperation', () => {
  it('should extract path parameters', () => {
    const op = routeToOperation({
      method: 'GET',
      path: '/users/:id',
      controllerName: 'UserController',
      actionName: 'getById',
    });

    expect(op.parameters).toHaveLength(1);
    expect(op.parameters![0].name).toBe('id');
    expect(op.parameters![0].in).toBe('path');
    expect(op.parameters![0].required).toBe(true);
  });

  it('should add request body for POST', () => {
    const op = routeToOperation({
      method: 'POST',
      path: '/users',
      controllerName: 'UserController',
      actionName: 'create',
      parameters: [{ name: 'body', source: 'body' }],
    });

    expect(op.requestBody).toBeDefined();
    expect(op.requestBody!.required).toBe(true);
  });

  it('should add tags from controller name', () => {
    const op = routeToOperation({
      method: 'GET',
      path: '/posts',
      controllerName: 'PostController',
      actionName: 'list',
    });

    expect(op.tags).toContain('Post');
  });
});
