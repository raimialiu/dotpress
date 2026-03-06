export function projectPackageJson(name: string): string {
  return JSON.stringify({
    name,
    version: '0.1.0',
    type: 'module',
    scripts: {
      dev: 'tsx watch src/main.ts',
      build: 'tsup src/main.ts --format esm --dts',
      start: 'node dist/main.js',
    },
    dependencies: {
      '@dotpress/core': 'latest',
      '@dotpress/adapter-node': 'latest',
    },
    devDependencies: {
      tsx: '^4.0.0',
      typescript: '^5.7.0',
      tsup: '^8.3.0',
    },
  }, null, 2);
}

export function projectTsConfig(): string {
  return JSON.stringify({
    compilerOptions: {
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'bundler',
      strict: true,
      esModuleInterop: true,
      experimentalDecorators: true,
      emitDecoratorMetadata: true,
      outDir: './dist',
      rootDir: './src',
    },
    include: ['src/**/*'],
  }, null, 2);
}

export function projectMainTs(): string {
  return `import { DotpressApplication } from '@dotpress/core';
import { nodeAdapter } from '@dotpress/adapter-node';

const builder = DotpressApplication.createBuilder();
builder.useHttpAdapter(nodeAdapter());

const app = await builder.build();

app.mapGet('/hello', async (ctx) => {
  ctx.response.json({ message: 'Hello from Dotpress!' });
});

await app.run(3000);
console.log('Server running on http://localhost:3000');
`;
}

export function controllerTemplate(name: string): string {
  const className = name.charAt(0).toUpperCase() + name.slice(1);
  return `import { Controller, Get, Post, ControllerBase } from '@dotpress/core';

@Controller('api/${name.toLowerCase()}')
export class ${className}Controller extends ControllerBase {
  @Get('/')
  async list() {
    return this.Ok([]);
  }

  @Get('/:id')
  async getById() {
    return this.Ok({});
  }

  @Post('/')
  async create() {
    return this.Created({});
  }
}
`;
}

export function commandTemplate(name: string): string {
  const className = name.charAt(0).toUpperCase() + name.slice(1);
  return `import { Command } from '@dotpress/mediatr';
import type { ICommandHandler } from '@dotpress/mediatr';
import type { ErrorOr } from '@dotpress/core';

export class ${className}Command extends Command<ErrorOr<string>> {
  constructor(/* add properties */) {
    super();
  }
}

export class ${className}Handler implements ICommandHandler<${className}Command, ErrorOr<string>> {
  async handle(command: ${className}Command): Promise<ErrorOr<string>> {
    // TODO: Implement
    throw new Error('Not implemented');
  }
}
`;
}

export function queryTemplate(name: string): string {
  const className = name.charAt(0).toUpperCase() + name.slice(1);
  return `import { Query } from '@dotpress/mediatr';
import type { IQueryHandler } from '@dotpress/mediatr';

export class ${className}Query extends Query<any> {
  constructor(/* add properties */) {
    super();
  }
}

export class ${className}Handler implements IQueryHandler<${className}Query, any> {
  async handle(query: ${className}Query): Promise<any> {
    // TODO: Implement
    throw new Error('Not implemented');
  }
}
`;
}
