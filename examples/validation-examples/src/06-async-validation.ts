/**
 * Example 6: Async Validation
 *
 * Shows how to use mustAsync() for validators that need to call
 * external services (database lookups, API calls, etc.).
 *
 * Also demonstrates the difference between validate() and validateSync().
 */
import { AbstractValidator } from '@dotpress/validation';
import { printHeader, printFailures, printSection } from './helpers.js';

interface RegisterUserRequest {
  username: string;
  email: string;
  referralCode: string;
}

// ─── Simulated external services ─────────────────────────────────────

const existingUsernames = new Set(['admin', 'root', 'superuser', 'alice']);
const existingEmails = new Set(['admin@example.com', 'alice@example.com']);
const validReferralCodes = new Set(['REF-2024', 'REF-VIP', 'REF-BETA']);

async function isUsernameAvailable(username: string): Promise<boolean> {
  // Simulate async DB lookup
  await new Promise((resolve) => setTimeout(resolve, 50));
  return !existingUsernames.has(username.toLowerCase());
}

async function isEmailAvailable(email: string): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 50));
  return !existingEmails.has(email.toLowerCase());
}

async function isValidReferralCode(code: string): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 30));
  return validReferralCodes.has(code);
}

// ─── Validator with async rules ──────────────────────────────────────

class RegisterUserValidator extends AbstractValidator<RegisterUserRequest> {
  constructor() {
    super();

    // Sync rules still work
    this.ruleFor((x) => x.username).notEmpty().minLength(3).maxLength(20);
    this.ruleFor((x) => x.email).notEmpty().emailAddress();

    // Async: check uniqueness against "database"
    this.ruleFor((x) => x.username).mustAsync(
      async (value) => await isUsernameAvailable(value),
      'Username is already taken',
    );

    this.ruleFor((x) => x.email).mustAsync(
      async (value) => await isEmailAvailable(value),
      'Email is already registered',
    );

    // Async: validate referral code only when provided
    this.ruleFor((x) => x.referralCode)
      .mustAsync(
        async (value) => {
          if (!value) return true; // optional field
          return await isValidReferralCode(value);
        },
        'Invalid referral code',
      );
  }
}

// ─── Sync-only validator for comparison ──────────────────────────────

class RegisterUserSyncValidator extends AbstractValidator<RegisterUserRequest> {
  constructor() {
    super();
    this.ruleFor((x) => x.username).notEmpty().minLength(3).maxLength(20);
    this.ruleFor((x) => x.email).notEmpty().emailAddress();
  }
}

async function main() {
  printHeader('Example 6: Async Validation');

  const asyncValidator = new RegisterUserValidator();
  const syncValidator = new RegisterUserSyncValidator();

  // --- Async validation with validate() ---
  printSection('Async: new unique user');
  printFailures(
    await asyncValidator.validate({
      username: 'newuser',
      email: 'newuser@example.com',
      referralCode: 'REF-2024',
    }),
  );

  printSection('Async: taken username + taken email');
  printFailures(
    await asyncValidator.validate({
      username: 'admin',
      email: 'alice@example.com',
      referralCode: '',
    }),
  );

  printSection('Async: invalid referral code');
  printFailures(
    await asyncValidator.validate({
      username: 'bob',
      email: 'bob@example.com',
      referralCode: 'INVALID',
    }),
  );

  // --- Sync validation with validateSync() ---
  printSection('Sync: using validateSync() for sync-only validator');
  const syncFailures = syncValidator.validateSync({
    username: 'ab',
    email: 'not-an-email',
    referralCode: '',
  });
  printFailures(syncFailures);

  // --- Show that validateSync() throws on async validators ---
  printSection('Sync: validateSync() throws on async validators');
  try {
    asyncValidator.validateSync({
      username: 'test',
      email: 'test@example.com',
      referralCode: '',
    });
  } catch (error) {
    console.log(`  ⚠️  ${(error as Error).message}`);
  }
}

main();
