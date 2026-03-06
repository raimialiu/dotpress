/**
 * Example 2: All Built-in Rule Methods
 *
 * Demonstrates every built-in RuleBuilder method available
 * out of the box.
 */
import { AbstractValidator } from '@dotpress/validation';
import { printHeader, printFailures, printSection } from './helpers.js';

// --- Data types ---

interface Product {
  name: string;
  sku: string;
  price: number;
  discount: number;
  rating: number;
  website: string;
  creditCard: string;
  zipCode: string;
  status: string;
  password: string;
  confirmPassword: string;
  description: string | null;
  quantity: number;
}

enum ProductStatus {
  Draft = 'draft',
  Active = 'active',
  Archived = 'archived',
}

// --- Validator showcasing all built-in rules ---

class ProductValidator extends AbstractValidator<Product> {
  constructor() {
    super();

    // String validators
    this.ruleFor((x) => x.name).notEmpty().minLength(3).maxLength(100);
    this.ruleFor((x) => x.sku).notEmpty().length(8); // exact length
    this.ruleFor((x) => x.zipCode).matches(/^\d{5}(-\d{4})?$/);

    // Numeric comparisons
    this.ruleFor((x) => x.price).greaterThan(0);
    this.ruleFor((x) => x.discount).greaterThanOrEqualTo(0).lessThanOrEqualTo(100);
    this.ruleFor((x) => x.rating).inclusiveBetween(1, 5);
    this.ruleFor((x) => x.quantity).exclusiveBetween(0, 1000);

    // Scale & precision (max 2 decimal places, 7 total digits)
    this.ruleFor((x) => x.price).scalePrecision(2, 7);

    // Format validators
    this.ruleFor((x) => x.website).isUrl();
    this.ruleFor((x) => x.creditCard).creditCard();

    // Enum check
    this.ruleFor((x) => x.status).isInEnum(ProductStatus);

    // Cross-property comparison
    this.ruleFor((x) => x.confirmPassword).equalTo((x) => x.password);

    // Not equal to a literal value
    this.ruleFor((x) => x.name).notEqual('DELETED');

    // Null checks
    this.ruleFor((x) => x.description).notNull();
  }
}

async function main() {
  printHeader('Example 2: All Built-in Rules');
  const validator = new ProductValidator();

  const validProduct: Product = {
    name: 'Widget Pro',
    sku: 'WDGT-001',
    price: 29.99,
    discount: 10,
    rating: 4,
    website: 'https://widgets.example.com',
    creditCard: '4111111111111111',
    zipCode: '90210',
    status: 'active',
    password: 'secret123',
    confirmPassword: 'secret123',
    description: 'A great product',
    quantity: 50,
  };

  printSection('Valid product');
  printFailures(await validator.validate(validProduct));

  printSection('Invalid product (many errors)');
  printFailures(
    await validator.validate({
      name: 'AB', // too short
      sku: 'SHORT', // not 8 chars
      price: -5, // not > 0
      discount: 150, // > 100
      rating: 6, // outside 1-5
      website: 'not-a-url', // invalid URL
      creditCard: '1234', // invalid Luhn
      zipCode: 'NOPE', // doesn't match regex
      status: 'unknown', // not in enum
      password: 'secret',
      confirmPassword: 'different', // doesn't match password
      description: null, // null when notNull required
      quantity: 0, // not exclusively > 0
    }),
  );
}

main();
