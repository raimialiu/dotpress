/**
 * Example 3: Conditional Validation
 *
 * Shows three approaches:
 *  - .when() / .unless() on individual rules
 *  - When() / Unless() on groups of rules
 *  - Combining both for complex scenarios
 */
import { AbstractValidator } from '@dotpress/validation';
import { printHeader, printFailures, printSection } from './helpers.js';

interface OrderRequest {
  orderType: 'standard' | 'express' | 'gift';
  recipientName: string;
  giftMessage: string;
  expressDeliveryDate: string;
  couponCode: string;
  totalAmount: number;
  billingAddress: string;
  shippingAddress: string;
  sameAsBilling: boolean;
}

// --- Approach A: .when() / .unless() on individual rules ---

class OrderValidatorA extends AbstractValidator<OrderRequest> {
  constructor() {
    super();
    // Always required
    this.ruleFor((x) => x.recipientName).notEmpty();
    this.ruleFor((x) => x.totalAmount).greaterThan(0);

    // Only required for gift orders — .when() applies to each validator individually
    this.ruleFor((x) => x.giftMessage)
      .notEmpty()
      .when((x) => x.orderType === 'gift');
    this.ruleFor((x) => x.giftMessage)
      .maxLength(200)
      .when((x) => x.orderType === 'gift');

    // Only required for express orders
    this.ruleFor((x) => x.expressDeliveryDate)
      .notEmpty()
      .when((x) => x.orderType === 'express');

    // Skip coupon validation for gift orders
    this.ruleFor((x) => x.couponCode)
      .minLength(5)
      .unless((x) => x.orderType === 'gift');
  }
}

// --- Approach B: When() / Unless() on groups of rules ---

class OrderValidatorB extends AbstractValidator<OrderRequest> {
  constructor() {
    super();

    // Always required
    this.ruleFor((x) => x.recipientName).notEmpty();
    this.ruleFor((x) => x.totalAmount).greaterThan(0);

    // Group: all gift-related rules
    this.When(
      (x) => x.orderType === 'gift',
      () => {
        this.ruleFor((x) => x.giftMessage).notEmpty().maxLength(200);
        this.ruleFor((x) => x.recipientName).minLength(2);
      },
    );

    // Group: all express-related rules
    this.When(
      (x) => x.orderType === 'express',
      () => {
        this.ruleFor((x) => x.expressDeliveryDate).notEmpty();
        this.ruleFor((x) => x.totalAmount).greaterThanOrEqualTo(25); // express minimum
      },
    );

    // Unless sameAsBilling, require shipping address
    this.Unless(
      (x) => x.sameAsBilling,
      () => {
        this.ruleFor((x) => x.shippingAddress).notEmpty();
      },
    );
  }
}

// --- Approach C: Combined for complex logic ---

class OrderValidatorC extends AbstractValidator<OrderRequest> {
  constructor() {
    super();
    this.ruleFor((x) => x.recipientName).notEmpty();

    // Group condition + per-rule condition combined
    this.When(
      (x) => x.orderType !== 'standard',
      () => {
        this.ruleFor((x) => x.giftMessage)
          .notEmpty()
          .when((x) => x.orderType === 'gift'); // only within non-standard, further narrow to gift

        this.ruleFor((x) => x.expressDeliveryDate)
          .notEmpty()
          .when((x) => x.orderType === 'express'); // only within non-standard, further narrow to express
      },
    );

    // Custom logic: high-value orders get extra scrutiny
    this.ruleFor((x) => x.billingAddress)
      .notEmpty()
      .minLength(10)
      .when((x) => x.totalAmount > 500);
  }
}

async function main() {
  printHeader('Example 3: Conditional Validation');

  const baseOrder: OrderRequest = {
    orderType: 'standard',
    recipientName: 'Bob',
    giftMessage: '',
    expressDeliveryDate: '',
    couponCode: 'SAVE10',
    totalAmount: 100,
    billingAddress: '123 Main St, Springfield',
    shippingAddress: '',
    sameAsBilling: true,
  };

  // --- Approach A ---
  console.log('\n📋 Approach A: Per-rule .when() / .unless()');
  const vA = new OrderValidatorA();

  printSection('Standard order (minimal rules)');
  printFailures(await vA.validate(baseOrder));

  printSection('Gift order missing gift message');
  printFailures(await vA.validate({ ...baseOrder, orderType: 'gift', giftMessage: '' }));

  printSection('Express order missing delivery date');
  printFailures(await vA.validate({ ...baseOrder, orderType: 'express' }));

  // --- Approach B ---
  console.log('\n📋 Approach B: Group When() / Unless()');
  const vB = new OrderValidatorB();

  printSection('Standard order — passes');
  printFailures(await vB.validate(baseOrder));

  printSection('Express order with low total');
  printFailures(await vB.validate({ ...baseOrder, orderType: 'express', totalAmount: 10 }));

  printSection('Not same-as-billing, missing shipping');
  printFailures(await vB.validate({ ...baseOrder, sameAsBilling: false }));

  // --- Approach C ---
  console.log('\n📋 Approach C: Combined conditions');
  const vC = new OrderValidatorC();

  printSection('High-value order with short billing address');
  printFailures(await vC.validate({ ...baseOrder, totalAmount: 600, billingAddress: 'Short' }));

  printSection('Gift order missing message');
  printFailures(await vC.validate({ ...baseOrder, orderType: 'gift' }));
}

main();
