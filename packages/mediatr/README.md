# @dotpress/mediatr

CQRS mediator pattern for Dotpress -- commands, queries, notifications, and pipeline behaviors. Inspired by MediatR for .NET.

## Installation

```bash
npm install @dotpress/mediatr @dotpress/core
```

## Usage

### Commands

```typescript
import type { IRequest, IRequestHandler } from '@dotpress/mediatr';

class CreateUserCommand implements IRequest<CreateUserResult> {
  constructor(public name: string, public email: string) {}
}

class CreateUserHandler implements IRequestHandler<CreateUserCommand, CreateUserResult> {
  async handle(command: CreateUserCommand): Promise<CreateUserResult> {
    // create user...
    return { id: '123', name: command.name };
  }
}
```

### Queries

```typescript
class GetUsersQuery implements IRequest<User[]> {}

class GetUsersHandler implements IRequestHandler<GetUsersQuery, User[]> {
  async handle(query: GetUsersQuery): Promise<User[]> {
    return db.users.findAll();
  }
}
```

### Notifications

```typescript
import type { INotification, INotificationHandler } from '@dotpress/mediatr';

class UserCreatedEvent implements INotification {
  constructor(public userId: string) {}
}

class SendWelcomeEmail implements INotificationHandler<UserCreatedEvent> {
  async handle(event: UserCreatedEvent) {
    await emailService.sendWelcome(event.userId);
  }
}

// Multiple handlers per notification
class UpdateAnalytics implements INotificationHandler<UserCreatedEvent> {
  async handle(event: UserCreatedEvent) {
    await analytics.track('user_created', event.userId);
  }
}
```

### Pipeline Behaviors

```typescript
import type { IPipelineBehavior } from '@dotpress/mediatr';

class LoggingBehavior implements IPipelineBehavior<any, any> {
  async handle(request: any, next: () => Promise<any>) {
    console.log('Handling:', request.constructor.name);
    const result = await next();
    console.log('Handled:', request.constructor.name);
    return result;
  }
}
```

### Validation Pipeline

```typescript
import { ValidationBehavior, ValidatorRegistry } from '@dotpress/mediatr';
import { AbstractValidator } from '@dotpress/validation';

class CreateUserValidator extends AbstractValidator<CreateUserCommand> {
  constructor() {
    super();
    this.ruleFor(x => x.name).notEmpty();
    this.ruleFor(x => x.email).emailAddress();
  }
}

const registry = new ValidatorRegistry();
registry.register(CreateUserCommand, CreateUserValidator);
handlerRegistry.registerPipelineBehaviorInstance(new ValidationBehavior(registry));
```

### Sending Requests

```typescript
import {
  mediatr,
  MediatRToken,
  type IMediator,
} from '@dotpress/mediatr';

builder.use(mediatr({
  handlers: [
    { requestType: CreateUserCommand, handlerType: CreateUserHandler },
    { requestType: GetUsersQuery, handlerType: GetUsersHandler },
  ],
  notificationHandlers: [
    { notificationType: UserCreatedEvent, handlerType: SendWelcomeEmail },
    { notificationType: UserCreatedEvent, handlerType: UpdateAnalytics },
  ],
}));

const app = await builder.build();
const mediator = app.services.getRequiredService<IMediator>(MediatRToken);

const result = await mediator.send(new CreateUserCommand('Alice', 'alice@example.com'));
await mediator.publish(new UserCreatedEvent(result.id));
```

## License

MIT
