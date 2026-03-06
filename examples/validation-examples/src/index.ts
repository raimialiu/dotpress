/**
 * @dotpress/validation — Examples Runner
 *
 * Run all examples:      pnpm start
 * Run one example:       pnpm start:basic
 *
 * Available examples:
 *   01 - Basic validation
 *   02 - All built-in rules
 *   03 - Conditional validation
 *   04 - Custom validators
 *   05 - Nested objects & collections
 *   06 - Async validation
 *   07 - Error handling & API responses
 *   08 - MediatR pipeline integration
 */

async function runAll() {
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║       @dotpress/validation — All Examples               ║');
  console.log('╚══════════════════════════════════════════════════════════╝');

  await import('./01-basic-validation.js');
  await import('./02-builtin-rules.js');
  await import('./03-conditional-validation.js');
  await import('./04-custom-validators.js');
  await import('./05-nested-and-collections.js');
  await import('./06-async-validation.js');
  await import('./07-error-handling.js');
  await import('./08-mediatr-pipeline.js');
}

runAll();
