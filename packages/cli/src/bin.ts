#!/usr/bin/env node
import { newProject, generate } from './commands.js';

const args = process.argv.slice(2);
const command = args[0];

function printHelp() {
  console.log(`
dotpress - CLI for Dotpress framework

Usage:
  dotpress new <project-name>                Create a new Dotpress project
  dotpress generate <type> <name>            Generate a file (controller, command, query)
  dotpress help                              Show this help message

Examples:
  dotpress new my-api
  dotpress generate controller user
  dotpress generate command createUser
  dotpress generate query getUsers
`);
}

try {
  switch (command) {
    case 'new': {
      const name = args[1];
      if (!name) {
        console.error('Error: Project name required. Usage: dotpress new <name>');
        process.exit(1);
      }
      newProject(name);
      console.log(`Project "${name}" created successfully!`);
      console.log(`\nNext steps:\n  cd ${name}\n  npm install\n  npm run dev`);
      break;
    }
    case 'generate':
    case 'g': {
      const type = args[1];
      const name = args[2];
      if (!type || !name) {
        console.error('Error: Type and name required. Usage: dotpress generate <type> <name>');
        process.exit(1);
      }
      const filePath = generate(type, name);
      console.log(`Generated: ${filePath}`);
      break;
    }
    case 'help':
    case '--help':
    case '-h':
    case undefined:
      printHelp();
      break;
    default:
      console.error(`Unknown command: ${command}`);
      printHelp();
      process.exit(1);
  }
} catch (err: any) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
