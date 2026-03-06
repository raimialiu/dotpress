import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  projectPackageJson,
  projectTsConfig,
  projectMainTs,
  controllerTemplate,
  commandTemplate,
  queryTemplate,
} from './templates.js';

export function newProject(name: string, targetDir?: string): void {
  const dir = targetDir || path.join(process.cwd(), name);

  if (fs.existsSync(dir)) {
    throw new Error(`Directory "${name}" already exists`);
  }

  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });

  fs.writeFileSync(path.join(dir, 'package.json'), projectPackageJson(name));
  fs.writeFileSync(path.join(dir, 'tsconfig.json'), projectTsConfig());
  fs.writeFileSync(path.join(dir, 'src', 'main.ts'), projectMainTs());
}

export function generate(type: string, name: string, outputDir?: string): string {
  const dir = outputDir || process.cwd();
  let content: string;
  let filename: string;

  switch (type) {
    case 'controller':
      content = controllerTemplate(name);
      filename = `${name.toLowerCase()}.controller.ts`;
      break;
    case 'command':
      content = commandTemplate(name);
      filename = `${name.toLowerCase()}.command.ts`;
      break;
    case 'query':
      content = queryTemplate(name);
      filename = `${name.toLowerCase()}.query.ts`;
      break;
    default:
      throw new Error(`Unknown generator type: ${type}. Available: controller, command, query`);
  }

  const filePath = path.join(dir, filename);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, content);
  return filePath;
}
