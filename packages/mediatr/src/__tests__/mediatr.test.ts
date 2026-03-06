import { describe, it, expect, vi } from 'vitest';
import { Command } from '../interfaces/command.interface.js';
import { Query } from '../interfaces/query.interface.js';
import { Notification, PublishStrategy } from '../interfaces/notification.interface.js';
import { HandlerRegistry } from '../mediator/handler-registry.js';
import { Mediator, NoHandlerFoundError } from '../mediator/mediator.js';
import type { ICommandHandler, IQueryHandler } from '../interfaces/request-handler.interface.js';
import type { INotificationHandler } from '../interfaces/notification.interface.js';
import type { IPipelineBehavior, RequestHandlerDelegate } from '../interfaces/pipeline-behavior.interface.js';

// --- Test Commands/Queries ---

class CreateUserCommand extends Command<string> {
  constructor(public readonly name: string, public readonly email: string) { super(); }
}

class GetUserQuery extends Query<{ id: string; name: string }> {
  constructor(public readonly id: string) { super(); }
}

class UserCreatedNotification extends Notification {
  constructor(public readonly userId: string) { super(); }
}

// --- Test Handlers ---

class CreateUserHandler implements ICommandHandler<CreateUserCommand, string> {
  async handle(command: CreateUserCommand): Promise<string> {
    return `user-${command.name}`;
  }
}

class GetUserHandler implements IQueryHandler<GetUserQuery, { id: string; name: string }> {
  async handle(query: GetUserQuery): Promise<{ id: string; name: string }> {
    return { id: query.id, name: 'Alice' };
  }
}

class LogUserCreatedHandler implements INotificationHandler<UserCreatedNotification> {
  handled = false;
  async handle(notification: UserCreatedNotification): Promise<void> {
    this.handled = true;
  }
}

class SendEmailHandler implements INotificationHandler<UserCreatedNotification> {
  handled = false;
  async handle(notification: UserCreatedNotification): Promise<void> {
    this.handled = true;
  }
}

// --- Test Behaviors ---

class TestBehavior implements IPipelineBehavior<any, any> {
  calls: string[] = [];

  async handle(request: any, next: RequestHandlerDelegate<any>): Promise<any> {
    this.calls.push(request.constructor.name);
    return next();
  }
}

describe('MediatR', () => {
  describe('Mediator.send()', () => {
    it('should send command to handler', async () => {
      const registry = new HandlerRegistry();
      registry.registerRequestHandler(CreateUserCommand, CreateUserHandler);
      const mediator = new Mediator(registry);

      const result = await mediator.send(new CreateUserCommand('Alice', 'alice@test.com'));
      expect(result).toBe('user-Alice');
    });

    it('should send query to handler', async () => {
      const registry = new HandlerRegistry();
      registry.registerRequestHandler(GetUserQuery, GetUserHandler);
      const mediator = new Mediator(registry);

      const result = await mediator.send(new GetUserQuery('123'));
      expect(result).toEqual({ id: '123', name: 'Alice' });
    });

    it('should throw when no handler found', async () => {
      const registry = new HandlerRegistry();
      const mediator = new Mediator(registry);

      await expect(mediator.send(new CreateUserCommand('x', 'x'))).rejects.toThrow(NoHandlerFoundError);
    });
  });

  describe('Mediator.publish()', () => {
    it('should publish to all notification handlers', async () => {
      const registry = new HandlerRegistry();
      const logHandler = new LogUserCreatedHandler();
      const emailHandler = new SendEmailHandler();

      // Register handler classes that return pre-made instances
      registry.registerNotificationHandler(UserCreatedNotification, class {
        handle = logHandler.handle.bind(logHandler);
      } as any);
      registry.registerNotificationHandler(UserCreatedNotification, class {
        handle = emailHandler.handle.bind(emailHandler);
      } as any);

      const mediator = new Mediator(registry);
      await mediator.publish(new UserCreatedNotification('user-1'));

      expect(logHandler.handled).toBe(true);
      expect(emailHandler.handled).toBe(true);
    });
  });

  describe('Pipeline behaviors', () => {
    it('should execute behaviors in pipeline order', async () => {
      const registry = new HandlerRegistry();
      registry.registerRequestHandler(CreateUserCommand, CreateUserHandler);

      const behavior = new TestBehavior();
      registry.registerPipelineBehaviorInstance(behavior);

      const mediator = new Mediator(registry);
      const result = await mediator.send(new CreateUserCommand('Bob', 'bob@test.com'));

      expect(result).toBe('user-Bob');
      expect(behavior.calls).toContain('CreateUserCommand');
    });

    it('should chain multiple behaviors', async () => {
      const order: string[] = [];
      const registry = new HandlerRegistry();
      registry.registerRequestHandler(CreateUserCommand, CreateUserHandler);

      registry.registerPipelineBehaviorInstance({
        async handle(req, next) {
          order.push('behavior-1');
          const result = await next();
          order.push('behavior-1-after');
          return result;
        },
      });
      registry.registerPipelineBehaviorInstance({
        async handle(req, next) {
          order.push('behavior-2');
          const result = await next();
          order.push('behavior-2-after');
          return result;
        },
      });

      const mediator = new Mediator(registry);
      await mediator.send(new CreateUserCommand('Test', 'test@test.com'));

      expect(order).toEqual(['behavior-1', 'behavior-2', 'behavior-2-after', 'behavior-1-after']);
    });
  });
});
