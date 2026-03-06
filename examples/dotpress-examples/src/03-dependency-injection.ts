/**
 * Example 3: Dependency Injection
 *
 * Shows how to register and resolve services using dotpress DI:
 *  - Singleton, Scoped, Transient lifetimes
 *  - InjectionToken for type-safe tokens
 *  - @FromServices to inject into controller methods
 *  - Manual resolution from the service provider
 */
import 'reflect-metadata';
import {
  DotpressApplication,
  InjectionToken,
  Controller,
  ControllerBase,
  Get,
  Post,
  FromBody,
  FromServices,
} from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';

// ─── Service interfaces & tokens ─────────────────────────────────────

interface IGreetingService {
  greet(name: string): string;
}

interface ICounterService {
  increment(): number;
  getCount(): number;
}

interface IIdGenerator {
  next(): string;
}

const GreetingToken = new InjectionToken<IGreetingService>('IGreetingService');
const CounterToken = new InjectionToken<ICounterService>('ICounterService');
const IdGeneratorToken = new InjectionToken<IIdGenerator>('IIdGenerator');

// ─── Service implementations ─────────────────────────────────────────

class GreetingService implements IGreetingService {
  private instanceId = Math.random().toString(36).slice(2, 6);
  greet(name: string) {
    return `Hello ${name}! (from instance ${this.instanceId})`;
  }
}

class CounterService implements ICounterService {
  private count = 0;
  private instanceId = Math.random().toString(36).slice(2, 6);
  increment() { return ++this.count; }
  getCount() { return this.count; }
  toString() { return `Counter[${this.instanceId}] count=${this.count}`; }
}

class IdGenerator implements IIdGenerator {
  private seq = 0;
  next() { return `id-${++this.seq}-${Date.now().toString(36)}`; }
}

// ─── Controller using DI ─────────────────────────────────────────────

@Controller('/api/di')
class DiDemoController extends ControllerBase {
  // @FromServices injects the service into the action method parameter
  @Get('/greet/:name')
  greet(
    @FromServices(GreetingToken.toString()) greeting: IGreetingService,
  ) {
    const name = this.Request.params.name;
    return this.Ok({
      message: greeting.greet(name),
      note: 'GreetingService is a SINGLETON — same instance every request',
    });
  }

  @Get('/counter')
  counter(
    @FromServices(CounterToken.toString()) counter: ICounterService,
  ) {
    const value = counter.increment();
    return this.Ok({
      count: value,
      note: 'CounterService is SCOPED — new instance per request, so always returns 1',
    });
  }

  @Post('/generate')
  generate(
    @FromServices(IdGeneratorToken.toString()) idGen: IIdGenerator,
  ) {
    return this.Ok({
      id1: idGen.next(),
      id2: idGen.next(),
      note: 'IdGenerator is TRANSIENT — new instance each time it is resolved',
    });
  }
}

// ─── Bootstrap ───────────────────────────────────────────────────────

async function main() {
  const builder = DotpressApplication.createBuilder();
  builder.useHttpAdapter(expressAdapter());

  // Register services with different lifetimes
  builder.services.addSingleton(GreetingToken.toString(), () => new GreetingService());
  builder.services.addScoped(CounterToken.toString(), () => new CounterService());
  builder.services.addTransient(IdGeneratorToken.toString(), () => new IdGenerator());

  const app = await builder.build();
  app.mapControllers();

  await app.run(3003);
  console.log(`
    Example 3: Dependency Injection
    =================================
    Endpoints:
      GET  http://localhost:3003/api/di/greet/Alice   (singleton — same instance ID every time)
      GET  http://localhost:3003/api/di/counter        (scoped — fresh counter each request)
      POST http://localhost:3003/api/di/generate       (transient — new generator each resolve)

    Press Ctrl+C to stop.
  `);
}

main();
