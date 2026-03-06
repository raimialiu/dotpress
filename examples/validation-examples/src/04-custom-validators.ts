/**
 * Example 4: Custom Validators
 *
 * Shows four approaches to custom validation logic:
 *  A. .must() — inline predicate
 *  B. PropertyValidator interface — reusable validator objects
 *  C. Composing validators with withMessage/withErrorCode/withSeverity
 *  D. Factory functions for parameterized validators
 */
import { AbstractValidator, type PropertyValidator } from '@dotpress/validation';
import { printHeader, printFailures, printSection } from './helpers.js';

interface PaymentRequest {
  cardNumber: string;
  amount: number;
  currency: string;
  merchantId: string;
  customerEmail: string;
  ipAddress: string;
  notes: string;
}

// ─── Approach A: Inline .must() predicates ───────────────────────────

class PaymentValidatorA extends AbstractValidator<PaymentRequest> {
  constructor() {
    super();

    this.ruleFor((x) => x.amount)
      .greaterThan(0)
      .must(
        (value) => value <= 10000,
        'Single transaction cannot exceed $10,000',
      );

    this.ruleFor((x) => x.currency)
      .notEmpty()
      .must(
        (value) => ['USD', 'EUR', 'GBP'].includes(value),
        'Currency must be USD, EUR, or GBP',
      );

    // .must() can access the full request for cross-field logic
    this.ruleFor((x) => x.amount).must(
      (value, request) => {
        if (request.currency === 'EUR') return value >= 1;
        return value >= 0.5;
      },
      'Amount does not meet minimum for selected currency',
    );
  }
}

// ─── Approach B: Reusable PropertyValidator objects ──────────────────

const ipAddressValidator: PropertyValidator = {
  isValid: (value: any) => {
    if (typeof value !== 'string') return false;
    const parts = value.split('.');
    if (parts.length !== 4) return false;
    return parts.every((p: string) => {
      const n = parseInt(p, 10);
      return !isNaN(n) && n >= 0 && n <= 255 && String(n) === p;
    });
  },
  getMessage: (prop) => `${prop} must be a valid IPv4 address`,
  errorCode: 'IPv4Address',
};

const noHtmlValidator: PropertyValidator = {
  isValid: (value: any) => {
    if (typeof value !== 'string') return true; // skip non-strings
    return !/<[^>]+>/.test(value);
  },
  getMessage: (prop) => `${prop} must not contain HTML tags`,
  errorCode: 'NoHtml',
};

class PaymentValidatorB extends AbstractValidator<PaymentRequest> {
  constructor() {
    super();

    // Plug in reusable validators
    this.ruleFor((x) => x.ipAddress).notEmpty().addValidator(ipAddressValidator);
    this.ruleFor((x) => x.notes).addValidator(noHtmlValidator);
  }
}

// ─── Approach C: Custom messages, codes, and severities ──────────────

class PaymentValidatorC extends AbstractValidator<PaymentRequest> {
  constructor() {
    super();

    this.ruleFor((x) => x.merchantId)
      .notEmpty()
      .withMessage('Merchant ID is required for processing')
      .withErrorCode('Payment.MerchantRequired');

    this.ruleFor((x) => x.amount)
      .greaterThan(0)
      .withErrorCode('Payment.InvalidAmount');

    // Warnings don't block validation by default in the pipeline
    this.ruleFor((x) => x.amount)
      .must((v) => v <= 5000, 'Large transactions may require additional review')
      .withSeverity('warning')
      .withErrorCode('Payment.LargeTransaction');

    // Info-level: purely informational
    this.ruleFor((x) => x.currency)
      .must((v) => v === 'USD', 'Non-USD transactions incur a conversion fee')
      .withSeverity('info')
      .withErrorCode('Payment.CurrencyConversion');
  }
}

// ─── Approach D: Factory functions for parameterized validators ──────

function currencyValidator(allowedCurrencies: string[]): PropertyValidator {
  return {
    isValid: (value) => typeof value === 'string' && allowedCurrencies.includes(value),
    getMessage: (prop) =>
      `${prop} must be one of: ${allowedCurrencies.join(', ')}`,
    errorCode: 'AllowedCurrency',
  };
}

function rangeValidator(min: number, max: number): PropertyValidator {
  return {
    isValid: (value) => typeof value === 'number' && value >= min && value <= max,
    getMessage: (prop) => `${prop} must be between ${min} and ${max}`,
    errorCode: 'Range',
  };
}

class PaymentValidatorD extends AbstractValidator<PaymentRequest> {
  constructor() {
    super();
    this.ruleFor((x) => x.currency).addValidator(currencyValidator(['USD', 'EUR', 'GBP', 'JPY']));
    this.ruleFor((x) => x.amount).addValidator(rangeValidator(0.01, 50000));
  }
}

async function main() {
  printHeader('Example 4: Custom Validators');

  const payment: PaymentRequest = {
    cardNumber: '4111111111111111',
    amount: 150,
    currency: 'USD',
    merchantId: 'MERCH-001',
    customerEmail: 'customer@example.com',
    ipAddress: '192.168.1.1',
    notes: 'Standard purchase',
  };

  // --- A: Inline .must() ---
  console.log('\n📋 Approach A: Inline .must() predicates');
  const vA = new PaymentValidatorA();

  printSection('Valid payment');
  printFailures(await vA.validate(payment));

  printSection('Amount too high + invalid currency');
  printFailures(await vA.validate({ ...payment, amount: 15000, currency: 'BTC' }));

  // --- B: Reusable PropertyValidator ---
  console.log('\n📋 Approach B: Reusable PropertyValidator objects');
  const vB = new PaymentValidatorB();

  printSection('Valid IP and clean notes');
  printFailures(await vB.validate(payment));

  printSection('Invalid IP + HTML in notes');
  printFailures(
    await vB.validate({ ...payment, ipAddress: '999.999.999.999', notes: '<script>alert("xss")</script>' }),
  );

  // --- C: Messages, codes, severities ---
  console.log('\n📋 Approach C: Custom messages, codes, severities');
  const vC = new PaymentValidatorC();

  printSection('Large EUR transaction (warning + info)');
  printFailures(await vC.validate({ ...payment, amount: 7500, currency: 'EUR' }));

  printSection('Missing merchant ID (error)');
  printFailures(await vC.validate({ ...payment, merchantId: '' }));

  // --- D: Factory functions ---
  console.log('\n📋 Approach D: Parameterized validator factories');
  const vD = new PaymentValidatorD();

  printSection('Valid with JPY (extended currencies)');
  printFailures(await vD.validate({ ...payment, currency: 'JPY' }));

  printSection('Invalid currency + amount out of range');
  printFailures(await vD.validate({ ...payment, currency: 'BTC', amount: 100000 }));
}

main();
