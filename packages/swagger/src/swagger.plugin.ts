import type { IDotpressPlugin, PluginRegistrationContext, PluginBuildContext } from '@dotpress/core';
import { OpenApiBuilder, type OpenApiDocument } from './openapi-builder.js';
import { generateSwaggerHtml, serveSwaggerSpec } from './swagger-ui.js';

export interface SwaggerPluginOptions {
  title?: string;
  version?: string;
  description?: string;
  path?: string;
  specPath?: string;
}

export class SwaggerPlugin implements IDotpressPlugin {
  readonly name = '@dotpress/swagger';
  readonly version = '0.1.0';

  private apiDoc?: OpenApiDocument;

  constructor(private options: SwaggerPluginOptions = {}) {}

  onRegister(_context: PluginRegistrationContext): void {}

  onBuild(context: PluginBuildContext): void {
    const docsPath = this.options.path || '/docs';
    const specPath = this.options.specPath || '/docs/openapi.json';

    const builder = new OpenApiBuilder({
      title: this.options.title || 'API Documentation',
      version: this.options.version || '1.0.0',
      description: this.options.description,
    });

    this.apiDoc = builder.build();

    // Serve Swagger UI
    context.adapter.route('GET', docsPath, async (ctx) => {
      ctx.response.header('Content-Type', 'text/html');
      ctx.response.send(generateSwaggerHtml(specPath));
    });

    // Serve OpenAPI spec
    context.adapter.route('GET', specPath, async (ctx) => {
      ctx.response.header('Content-Type', 'application/json');
      ctx.response.send(serveSwaggerSpec(this.apiDoc!));
    });

    context.logger.info(`[Swagger] Documentation available at ${docsPath}`);
  }

  getDocument(): OpenApiDocument | undefined {
    return this.apiDoc;
  }
}

export function swagger(options?: SwaggerPluginOptions): SwaggerPlugin {
  return new SwaggerPlugin(options);
}
