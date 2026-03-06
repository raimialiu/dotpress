import type { ValidationFailure } from '@dotpress/validation';

export function printHeader(title: string): void {
  console.log('\n' + '='.repeat(60));
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

export function printFailures(failures: ValidationFailure[]): void {
  if (failures.length === 0) {
    console.log('  ✅ Validation passed — no errors');
    return;
  }
  console.log(`  ❌ ${failures.length} validation error(s):`);
  for (const f of failures) {
    const severity = f.severity ? `[${f.severity}]` : '[error]';
    const code = f.errorCode ? ` (${f.errorCode})` : '';
    console.log(`     ${severity} ${f.propertyName}: ${f.errorMessage}${code}`);
  }
}

export function printSection(label: string): void {
  console.log(`\n  --- ${label} ---`);
}
