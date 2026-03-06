/**
 * Example 5: Nested Object & Collection Validation
 *
 * Shows two key features:
 *  - setValidator() for delegating validation to a child AbstractValidator
 *  - ruleForEach() for validating each element of an array
 */
import { AbstractValidator } from '@dotpress/validation';
import { printHeader, printFailures, printSection } from './helpers.js';

// ─── Domain types ────────────────────────────────────────────────────

interface Address {
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

interface LineItem {
  productName: string;
  quantity: number;
  unitPrice: number;
}

interface Order {
  customerName: string;
  billingAddress: Address;
  shippingAddress: Address;
  items: LineItem[];
  tags: string[];
}

// ─── Child validators ────────────────────────────────────────────────

class AddressValidator extends AbstractValidator<Address> {
  constructor() {
    super();
    this.ruleFor((x) => x.street).notEmpty().minLength(5);
    this.ruleFor((x) => x.city).notEmpty();
    this.ruleFor((x) => x.state).notEmpty().length(2); // e.g. "CA"
    this.ruleFor((x) => x.zip).notEmpty().matches(/^\d{5}$/);
    this.ruleFor((x) => x.country).notEmpty();
  }
}

class LineItemValidator extends AbstractValidator<LineItem> {
  constructor() {
    super();
    this.ruleFor((x) => x.productName).notEmpty();
    this.ruleFor((x) => x.quantity).greaterThan(0).lessThanOrEqualTo(999);
    this.ruleFor((x) => x.unitPrice).greaterThan(0);
  }
}

// ─── Approach A: setValidator() for nested objects ───────────────────
//
// Failures from the child validator get prefixed:
//   billingAddress.street, billingAddress.city, etc.

class OrderValidatorWithNested extends AbstractValidator<Order> {
  constructor() {
    super();
    this.ruleFor((x) => x.customerName).notEmpty().minLength(2);
    this.ruleFor((x) => x.billingAddress).setValidator(new AddressValidator());
    this.ruleFor((x) => x.shippingAddress).setValidator(new AddressValidator());
  }
}

// ─── Approach B: ruleForEach() for arrays ────────────────────────────
//
// Failures get indexed property names:
//   tags[0], tags[1], items[2], etc.

class OrderValidatorWithCollections extends AbstractValidator<Order> {
  constructor() {
    super();
    this.ruleFor((x) => x.customerName).notEmpty();

    // Simple array: validate each tag string
    this.ruleForEach((x) => x.tags).notEmpty().minLength(2).maxLength(20);

    // Complex array: validate each line item with a child validator
    this.ruleForEach((x) => x.items).setValidator(new LineItemValidator());
  }
}

// ─── Approach C: Combined nested + collection ────────────────────────

class FullOrderValidator extends AbstractValidator<Order> {
  constructor() {
    super();
    this.ruleFor((x) => x.customerName).notEmpty().minLength(2);
    this.ruleFor((x) => x.billingAddress).setValidator(new AddressValidator());
    this.ruleFor((x) => x.shippingAddress).setValidator(new AddressValidator());
    this.ruleForEach((x) => x.tags).notEmpty().minLength(2);
    this.ruleForEach((x) => x.items).setValidator(new LineItemValidator());
  }
}

async function main() {
  printHeader('Example 5: Nested Object & Collection Validation');

  const validAddress: Address = {
    street: '123 Main Street',
    city: 'Springfield',
    state: 'IL',
    zip: '62701',
    country: 'US',
  };

  const invalidAddress: Address = {
    street: 'Hi', // too short
    city: '',     // empty
    state: 'Illinois', // not 2 chars
    zip: 'abc',  // not 5 digits
    country: '',
  };

  // --- A: Nested objects ---
  console.log('\n📋 Approach A: setValidator() for nested objects');
  const vA = new OrderValidatorWithNested();

  printSection('Valid addresses');
  printFailures(
    await vA.validate({
      customerName: 'Alice',
      billingAddress: validAddress,
      shippingAddress: validAddress,
      items: [],
      tags: [],
    }),
  );

  printSection('Invalid billing address (note prefixed property names)');
  printFailures(
    await vA.validate({
      customerName: 'Alice',
      billingAddress: invalidAddress,
      shippingAddress: validAddress,
      items: [],
      tags: [],
    }),
  );

  // --- B: Collections ---
  console.log('\n📋 Approach B: ruleForEach() for arrays');
  const vB = new OrderValidatorWithCollections();

  printSection('Valid tags and items');
  printFailures(
    await vB.validate({
      customerName: 'Bob',
      billingAddress: validAddress,
      shippingAddress: validAddress,
      tags: ['electronics', 'sale'],
      items: [
        { productName: 'Widget', quantity: 2, unitPrice: 9.99 },
        { productName: 'Gadget', quantity: 1, unitPrice: 49.99 },
      ],
    }),
  );

  printSection('Invalid tags and items (note indexed property names)');
  printFailures(
    await vB.validate({
      customerName: 'Bob',
      billingAddress: validAddress,
      shippingAddress: validAddress,
      tags: ['ok', '', 'x'], // tags[1] empty, tags[2] too short
      items: [
        { productName: 'Widget', quantity: 2, unitPrice: 9.99 }, // valid
        { productName: '', quantity: 0, unitPrice: -5 },          // all invalid
      ],
    }),
  );

  // --- C: Full combined ---
  console.log('\n📋 Approach C: Full combined validator');
  const vC = new FullOrderValidator();

  printSection('Everything invalid');
  printFailures(
    await vC.validate({
      customerName: '',
      billingAddress: invalidAddress,
      shippingAddress: invalidAddress,
      tags: ['', 'a'],
      items: [{ productName: '', quantity: 0, unitPrice: 0 }],
    }),
  );
}

main();
