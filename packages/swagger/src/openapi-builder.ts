export interface OpenApiInfo {
  title: string;
  version: string;
  description?: string;
}

export interface OpenApiParameter {
  name: string;
  in: 'path' | 'query' | 'header';
  required?: boolean;
  schema?: { type: string };
}

export interface OpenApiRequestBody {
  required?: boolean;
  content?: Record<string, { schema?: any }>;
}

export interface OpenApiResponse {
  description: string;
  content?: Record<string, { schema?: any }>;
}

export interface OpenApiOperation {
  summary?: string;
  tags?: string[];
  parameters?: OpenApiParameter[];
  requestBody?: OpenApiRequestBody;
  responses: Record<string, OpenApiResponse>;
}

export interface OpenApiPath {
  [method: string]: OpenApiOperation;
}

export interface OpenApiDocument {
  openapi: string;
  info: OpenApiInfo;
  paths: Record<string, OpenApiPath>;
  components?: { schemas?: Record<string, any> };
}

export class OpenApiBuilder {
  private doc: OpenApiDocument;

  constructor(info: OpenApiInfo) {
    this.doc = {
      openapi: '3.0.3',
      info,
      paths: {},
      components: { schemas: {} },
    };
  }

  addPath(path: string, method: string, operation: OpenApiOperation): this {
    if (!this.doc.paths[path]) {
      this.doc.paths[path] = {};
    }
    this.doc.paths[path][method.toLowerCase()] = operation;
    return this;
  }

  addSchema(name: string, schema: any): this {
    if (!this.doc.components) this.doc.components = { schemas: {} };
    if (!this.doc.components.schemas) this.doc.components.schemas = {};
    this.doc.components.schemas[name] = schema;
    return this;
  }

  build(): OpenApiDocument {
    return structuredClone(this.doc);
  }
}
