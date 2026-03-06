/**
 * Example 7: Error Handling & API Responses
 *
 * Shows how to use ValidationException to build structured
 * error responses for APIs, forms, and logging.
 */
import {
  AbstractValidator,
  ValidationException,
  type ValidationFailure,
} from '@dotpress/validation';
import { printHeader, printSection } from './helpers.js';

interface ContactFormRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
  phone: string;
}

class ContactFormValidator extends AbstractValidator<ContactFormRequest> {
  constructor() {
    super();
    this.ruleFor((x) => x.name).notEmpty().minLength(2).maxLength(100);
    this.ruleFor((x) => x.email).notEmpty().emailAddress();
    this.ruleFor((x) => x.subject).notEmpty().maxLength(200);
    this.ruleFor((x) => x.message).notEmpty().minLength(10).maxLength(5000);
    this.ruleFor((x) => x.phone)
      .matches(/^\+?\d{10,15}$/, 'Phone must be 10-15 digits')
      .withSeverity('warning')
      .withErrorCode('Contact.PhoneFormat');
  }
}

// ─── Approach A: Try/catch with ValidationException ──────────────────

async function handleWithTryCatch(request: ContactFormRequest) {
  printSection('Approach A: Try/catch with ValidationException');

  const validator = new ContactFormValidator();
  const failures = await validator.validate(request);

  // Filter to only errors (skip warnings/info)
  const errors = failures.filter((f) => !f.severity || f.severity === 'error');
  const warnings = failures.filter((f) => f.severity === 'warning');

  if (errors.length > 0) {
    try {
      throw new ValidationException(errors);
    } catch (ex) {
      if (ex instanceof ValidationException) {
        console.log(`  Exception name: ${ex.name}`);
        console.log(`  Message:\n    ${ex.message.replace(/\n/g, '\n    ')}`);
      }
    }
  }

  if (warnings.length > 0) {
    console.log(`\n  ⚠️  ${warnings.length} warning(s) (non-blocking):`);
    for (const w of warnings) {
      console.log(`     ${w.propertyName}: ${w.errorMessage}`);
    }
  }
}

// ─── Approach B: Structured API response ─────────────────────────────

async function handleAsApiResponse(request: ContactFormRequest) {
  printSection('Approach B: Structured API response (toResponse)');

  const validator = new ContactFormValidator();
  const failures = await validator.validate(request);
  const errors = failures.filter((f) => !f.severity || f.severity === 'error');

  if (errors.length > 0) {
    const ex = new ValidationException(errors);
    const response = ex.toResponse();

    console.log('  HTTP 422 response body:');
    console.log(`  ${JSON.stringify(response, null, 2).replace(/\n/g, '\n  ')}`);
  } else {
    console.log('  HTTP 200 — valid request');
  }
}

// ─── Approach C: Grouped by property (for form UIs) ──────────────────

async function handleForFormUI(request: ContactFormRequest) {
  printSection('Approach C: Grouped by property (for form UIs)');

  const validator = new ContactFormValidator();
  const failures = await validator.validate(request);

  if (failures.length === 0) {
    console.log('  All fields valid');
    return;
  }

  const ex = new ValidationException(failures);
  const grouped = ex.getErrorsByProperty();

  console.log('  Form field errors:');
  for (const [field, messages] of Object.entries(grouped)) {
    console.log(`    📌 ${field}:`);
    for (const msg of messages) {
      console.log(`       - ${msg}`);
    }
  }
}

// ─── Approach D: Working directly with failures ──────────────────────

async function handleWithRawFailures(request: ContactFormRequest) {
  printSection('Approach D: Working directly with ValidationFailure[]');

  const validator = new ContactFormValidator();
  const failures = await validator.validate(request);

  // Categorize by severity
  const byLevel: Record<string, ValidationFailure[]> = {};
  for (const f of failures) {
    const level = f.severity || 'error';
    (byLevel[level] ??= []).push(f);
  }

  for (const [level, items] of Object.entries(byLevel)) {
    console.log(`\n  [${level.toUpperCase()}] — ${items.length} issue(s):`);
    for (const item of items) {
      console.log(
        `    ${item.propertyName}: ${item.errorMessage}` +
        (item.errorCode ? ` (code: ${item.errorCode})` : '') +
        (item.attemptedValue !== undefined ? ` [got: ${JSON.stringify(item.attemptedValue)}]` : ''),
      );
    }
  }
}

async function main() {
  printHeader('Example 7: Error Handling & API Responses');

  const invalidRequest: ContactFormRequest = {
    name: '',
    email: 'bad-email',
    subject: '',
    message: 'Short',
    phone: '123', // warning: too short
  };

  await handleWithTryCatch(invalidRequest);
  await handleAsApiResponse(invalidRequest);
  await handleForFormUI(invalidRequest);
  await handleWithRawFailures(invalidRequest);
}

main();
