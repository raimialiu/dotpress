/**
 * Example 8: Error Handling with ErrorOr
 *
 * Shows the ErrorOr<T> pattern for railway-oriented error handling:
 *  - ErrorOr.success(value) / ErrorOr.failure(errors)
 *  - AppError types: Validation, NotFound, Conflict, Unauthorized, etc.
 *  - ControllerBase helpers: FromErrorOr, CreatedFromErrorOr, Problem
 *  - Clean separation between domain errors and HTTP responses
 */
import 'reflect-metadata';
import {
  DotpressApplication,
  Controller,
  ControllerBase,
  Get,
  Post,
  Put,
  FromBody,
  FromRoute,
  ErrorOr,
  AppError,
  ErrorType,
} from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';

// ─── Domain ──────────────────────────────────────────────────────────

interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
}

const products: Map<string, Product> = new Map();
let nextId = 1;

// ─── Service layer (returns ErrorOr instead of throwing) ─────────────

class ProductService {
  create(name: string, price: number): ErrorOr<Product> {
    // Validation errors
    const errors: AppError[] = [];
    if (!name || name.length < 2) {
      errors.push(AppError.validation('Product.Name', 'Name must be at least 2 characters'));
    }
    if (price <= 0) {
      errors.push(AppError.validation('Product.Price', 'Price must be positive'));
    }
    if (errors.length > 0) {
      return ErrorOr.failure(...errors);
    }

    // Conflict: duplicate names
    const existing = Array.from(products.values()).find((p) => p.name === name);
    if (existing) {
      return ErrorOr.failure(AppError.conflict('Product.Duplicate', `Product "${name}" already exists`));
    }

    const product: Product = { id: String(nextId++), name, price, stock: 0 };
    products.set(product.id, product);
    return ErrorOr.success(product);
  }

  getById(id: string): ErrorOr<Product> {
    const product = products.get(id);
    if (!product) {
      return ErrorOr.failure(AppError.notFound('Product.NotFound', `Product ${id} not found`));
    }
    return ErrorOr.success(product);
  }

  updateStock(id: string, quantity: number): ErrorOr<Product> {
    const product = products.get(id);
    if (!product) {
      return ErrorOr.failure(AppError.notFound('Product.NotFound', `Product ${id} not found`));
    }
    if (quantity < 0) {
      return ErrorOr.failure(AppError.validation('Product.Stock', 'Stock cannot be negative'));
    }
    product.stock = quantity;
    return ErrorOr.success(product);
  }

  purchase(id: string, qty: number): ErrorOr<Product> {
    const product = products.get(id);
    if (!product) {
      return ErrorOr.failure(AppError.notFound('Product.NotFound', `Product ${id} not found`));
    }
    if (product.stock < qty) {
      return ErrorOr.failure(
        AppError.create(ErrorType.Failure, 'Product.InsufficientStock', `Only ${product.stock} in stock`),
      );
    }
    product.stock -= qty;
    return ErrorOr.success(product);
  }
}

const productService = new ProductService();

// ─── Controller ──────────────────────────────────────────────────────

@Controller('/api/products')
class ProductController extends ControllerBase {
  @Get()
  getAll() {
    return this.Ok(Array.from(products.values()));
  }

  @Get('/:id')
  getById(@FromRoute('id') id: string) {
    const result = productService.getById(id);
    // FromErrorOr maps success → 200, error → appropriate HTTP status
    return this.FromErrorOr(result);
  }

  @Post()
  create(@FromBody() body: { name: string; price: number }) {
    const result = productService.create(body.name, body.price);
    // CreatedFromErrorOr maps success → 201, error → appropriate status
    return this.CreatedFromErrorOr(result, `/api/products/${result.isError ? '' : result.value.id}`);
  }

  @Put('/:id/stock')
  updateStock(@FromRoute('id') id: string, @FromBody() body: { quantity: number }) {
    const result = productService.updateStock(id, body.quantity);
    return this.FromErrorOr(result);
  }

  @Post('/:id/purchase')
  purchase(@FromRoute('id') id: string, @FromBody() body: { quantity: number }) {
    const result = productService.purchase(id, body.quantity);

    // Manual error handling with match()
    return result.match(
      (product) => this.Ok({ message: `Purchased ${body.quantity} of ${product.name}`, product }),
      (errors) => this.Problem(errors[0]),
    );
  }
}

// ─── Bootstrap ───────────────────────────────────────────────────────

async function main() {
  const builder = DotpressApplication.createBuilder();
  builder.useHttpAdapter(expressAdapter());

  const app = await builder.build();
  app.mapControllers();

  await app.run(3008);
  console.log(`
    Example 8: Error Handling with ErrorOr
    ========================================
    Endpoints:
      GET  http://localhost:3008/api/products
      GET  http://localhost:3008/api/products/:id
      POST http://localhost:3008/api/products           { "name": "Widget", "price": 9.99 }
      PUT  http://localhost:3008/api/products/:id/stock  { "quantity": 100 }
      POST http://localhost:3008/api/products/:id/purchase { "quantity": 5 }

    Try:
      POST with empty name → 400 (validation)
      POST same name twice → 409 (conflict)
      GET  unknown ID → 404 (not found)
      Purchase more than stock → 500 (failure)

    Press Ctrl+C to stop.
  `);
}

main();
