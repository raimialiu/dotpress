import { describe, it, expect, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { newProject, generate } from '../commands.js';
import { controllerTemplate, commandTemplate, queryTemplate } from '../templates.js';

function createTempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'dotpress-test-'));
}

describe('Templates', () => {
  it('should generate controller template', () => {
    const content = controllerTemplate('user');
    expect(content).toContain('UserController');
    expect(content).toContain("@Controller('api/user')");
    expect(content).toContain('@Get');
    expect(content).toContain('@Post');
  });

  it('should generate command template', () => {
    const content = commandTemplate('createUser');
    expect(content).toContain('CreateUserCommand');
    expect(content).toContain('CreateUserHandler');
    expect(content).toContain('ICommandHandler');
  });

  it('should generate query template', () => {
    const content = queryTemplate('getUsers');
    expect(content).toContain('GetUsersQuery');
    expect(content).toContain('GetUsersHandler');
    expect(content).toContain('IQueryHandler');
  });
});

describe('newProject', () => {
  let tempDir: string;

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('should create a new project', () => {
    tempDir = createTempDir();
    const projectDir = path.join(tempDir, 'my-app');

    newProject('my-app', projectDir);

    expect(fs.existsSync(path.join(projectDir, 'package.json'))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, 'tsconfig.json'))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, 'src', 'main.ts'))).toBe(true);

    const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, 'package.json'), 'utf-8'));
    expect(pkg.name).toBe('my-app');
    expect(pkg.dependencies['@dotpress/core']).toBeDefined();
  });

  it('should throw if directory exists', () => {
    tempDir = createTempDir();
    const projectDir = path.join(tempDir, 'existing');
    fs.mkdirSync(projectDir);

    expect(() => newProject('existing', projectDir)).toThrow('already exists');
  });
});

describe('generate', () => {
  let tempDir: string;

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('should generate a controller file', () => {
    tempDir = createTempDir();
    const filePath = generate('controller', 'product', tempDir);

    expect(fs.existsSync(filePath)).toBe(true);
    expect(filePath).toContain('product.controller.ts');

    const content = fs.readFileSync(filePath, 'utf-8');
    expect(content).toContain('ProductController');
  });

  it('should generate a command file', () => {
    tempDir = createTempDir();
    const filePath = generate('command', 'createOrder', tempDir);

    expect(fs.existsSync(filePath)).toBe(true);
    const content = fs.readFileSync(filePath, 'utf-8');
    expect(content).toContain('CreateOrderCommand');
  });

  it('should throw on unknown type', () => {
    tempDir = createTempDir();
    expect(() => generate('unknown', 'test', tempDir)).toThrow('Unknown generator type');
  });
});
