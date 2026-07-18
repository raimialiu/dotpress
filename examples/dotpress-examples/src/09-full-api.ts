/**
 * Example 9: Full API Application
 *
 * Combines everything into a realistic API:
 *  - Express adapter
 *  - MediatR for CQRS (commands, queries, notifications)
 *  - Validation pipeline
 *  - Auth plugin with JWT
 *  - Swagger documentation
 *  - Background jobs
 *  - Multiple controllers
 *  - ErrorOr pattern
 *  - Custom middleware plugin
 */
import 'reflect-metadata';
import {
  DotpressApplication,
  Controller,
  ControllerBase,
  Get,
  Post,
  Delete,
  FromBody,
  FromRoute,
  FromQuery,
  FromServices,
  ErrorOr,
  AppError,
  type IDotpressPlugin,
  type PluginBuildContext,
} from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';
import {
  mediatr,
  MediatRToken,
  Command,
  Query,
  Notification,
  ValidationBehavior,
  type IMediator,
  type ICommandHandler,
  type IQueryHandler,
  type INotificationHandler,
} from '@dotpress/mediatr';
import {
  AbstractValidator,
  ValidationException,
  ValidatorRegistry,
} from '@dotpress/validation';
import { auth, AllowAnonymous, Authorize, getUser, ClaimTypes } from '@dotpress/auth';
import { swagger } from '@dotpress/swagger';
import { jobs, type JobRunner } from '@dotpress/jobs';

// ─── Domain models ───────────────────────────────────────────────────

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  assigneeId: string;
  createdAt: string;
  completedAt?: string;
}

const tasks: Map<string, Task> = new Map();
let taskId = 1;

// ─── CQRS: Commands ──────────────────────────────────────────────────

class CreateTaskCommand extends Command<Task> {
  constructor(
    public readonly title: string,
    public readonly description: string,
    public readonly assigneeId: string,
  ) { super(); }
}

class CompleteTaskCommand extends Command<Task> {
  constructor(public readonly taskId: string) { super(); }
}

class DeleteTaskCommand extends Command<void> {
  constructor(public readonly taskId: string) { super(); }
}

// ─── CQRS: Queries ───────────────────────────────────────────────────

class GetTasksQuery extends Query<Task[]> {
  constructor(
    public readonly status?: string,
    public readonly assigneeId?: string,
  ) { super(); }
}

class GetTaskByIdQuery extends Query<Task | null> {
  constructor(public readonly taskId: string) { super(); }
}

// ─── CQRS: Notifications ────────────────────────────────────────────

class TaskCreatedNotification extends Notification {
  constructor(public readonly task: Task) { super(); }
}

class TaskCompletedNotification extends Notification {
  constructor(public readonly task: Task) { super(); }
}

// ─── Validators ──────────────────────────────────────────────────────

class CreateTaskValidator extends AbstractValidator<CreateTaskCommand> {
  constructor() {
    super();
    this.ruleFor((x) => x.title)
      .notEmpty()
      .minLength(3)
      .maxLength(200);

    this.ruleFor((x) => x.description)
      .maxLength(2000);

    this.ruleFor((x) => x.assigneeId)
      .notEmpty()
      .withMessage('Assignee is required');
  }
}

// ─── Handlers ────────────────────────────────────────────────────────

class CreateTaskHandler implements ICommandHandler<CreateTaskCommand, Task> {
  async handle(cmd: CreateTaskCommand): Promise<Task> {
    const task: Task = {
      id: String(taskId++),
      title: cmd.title,
      description: cmd.description,
      status: 'todo',
      assigneeId: cmd.assigneeId,
      createdAt: new Date().toISOString(),
    };
    tasks.set(task.id, task);
    return task;
  }
}

class CompleteTaskHandler implements ICommandHandler<CompleteTaskCommand, Task> {
  async handle(cmd: CompleteTaskCommand): Promise<Task> {
    const task = tasks.get(cmd.taskId);
    if (!task) throw new Error(`Task ${cmd.taskId} not found`);
    task.status = 'done';
    task.completedAt = new Date().toISOString();
    return task;
  }
}

class DeleteTaskHandler implements ICommandHandler<DeleteTaskCommand, void> {
  async handle(cmd: DeleteTaskCommand): Promise<void> {
    tasks.delete(cmd.taskId);
  }
}

class GetTasksHandler implements IQueryHandler<GetTasksQuery, Task[]> {
  async handle(query: GetTasksQuery): Promise<Task[]> {
    let items = Array.from(tasks.values());
    if (query.status) items = items.filter((t) => t.status === query.status);
    if (query.assigneeId) items = items.filter((t) => t.assigneeId === query.assigneeId);
    return items;
  }
}

class GetTaskByIdHandler implements IQueryHandler<GetTaskByIdQuery, Task | null> {
  async handle(query: GetTaskByIdQuery): Promise<Task | null> {
    return tasks.get(query.taskId) ?? null;
  }
}

class LogTaskCreated implements INotificationHandler<TaskCreatedNotification> {
  async handle(n: TaskCreatedNotification): Promise<void> {
    console.log(`  [Event] Task created: "${n.task.title}" assigned to ${n.task.assigneeId}`);
  }
}

class LogTaskCompleted implements INotificationHandler<TaskCompletedNotification> {
  async handle(n: TaskCompletedNotification): Promise<void> {
    console.log(`  [Event] Task completed: "${n.task.title}"`);
  }
}

// ─── CORS Plugin ─────────────────────────────────────────────────────

class CorsPlugin implements IDotpressPlugin {
  readonly name = 'cors';
  readonly version = '1.0.0';
  onRegister() {}
  onBuild(context: PluginBuildContext): void {
    context.adapter.use(async (ctx, next) => {
      ctx.response.header('Access-Control-Allow-Origin', '*');
      ctx.response.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,PATCH');
      ctx.response.header('Access-Control-Allow-Headers', 'Content-Type,Authorization');
      if (ctx.request.method === 'OPTIONS') {
        ctx.response.status(204).send('');
        return;
      }
      await next();
    });
  }
}

// ─── Controllers ─────────────────────────────────────────────────────

@Controller('/api/tasks')
class TaskController extends ControllerBase {
  @Get()
  @AllowAnonymous()
  async list(
    @FromQuery('status') status: string | undefined,
    @FromQuery('assigneeId') assigneeId: string | undefined,
    @FromServices(MediatRToken) mediator: IMediator,
  ) {
    const result = await mediator.send(new GetTasksQuery(status, assigneeId));
    return this.Ok(result);
  }

  @Get('/:id')
  @AllowAnonymous()
  async getById(
    @FromRoute('id') id: string,
    @FromServices(MediatRToken) mediator: IMediator,
  ) {
    const task = await mediator.send(new GetTaskByIdQuery(id));
    if (!task) return this.NotFound(`Task ${id} not found`);
    return this.Ok(task);
  }

  @Post()
  @Authorize()
  async create(
    @FromBody() body: { title: string; description: string },
    @FromServices(MediatRToken) mediator: IMediator,
  ) {
    const user = getUser(this.HttpContext);
    const assigneeId = user?.findFirst(ClaimTypes.Sub) || 'anonymous';

    try {
      const task = await mediator.send(
        new CreateTaskCommand(body.title, body.description || '', assigneeId),
      );
      await mediator.publish(new TaskCreatedNotification(task));
      return this.Created(task, `/api/tasks/${task.id}`);
    } catch (error) {
      if (error instanceof ValidationException) {
        return this.UnprocessableEntity(
          error.failures.map((f) => ({ code: f.errorCode || 'Validation', message: `${f.propertyName}: ${f.errorMessage}` })),
        );
      }
      throw error;
    }
  }

  @Post('/:id/complete')
  @Authorize()
  async complete(
    @FromRoute('id') id: string,
    @FromServices(MediatRToken) mediator: IMediator,
  ) {
    const existing = await mediator.send(new GetTaskByIdQuery(id));
    if (!existing) return this.NotFound(`Task ${id} not found`);

    const task = await mediator.send(new CompleteTaskCommand(id));
    await mediator.publish(new TaskCompletedNotification(task));
    return this.Ok(task);
  }

  @Delete('/:id')
  @Authorize('admin')
  async delete(
    @FromRoute('id') id: string,
    @FromServices(MediatRToken) mediator: IMediator,
  ) {
    await mediator.send(new DeleteTaskCommand(id));
    return this.NoContent();
  }
}

@Controller('/api/health')
class HealthController extends ControllerBase {
  @Get()
  @AllowAnonymous()
  health() {
    return this.Ok({
      status: 'healthy',
      uptime: process.uptime(),
      taskCount: tasks.size,
      timestamp: new Date().toISOString(),
    });
  }
}

// ─── Helper: fake JWT for demo ───────────────────────────────────────

function fakeJwt(payload: Record<string, any>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({
    ...payload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  })).toString('base64url');
  return `${header}.${body}.fakesig`;
}

// ─── Bootstrap ───────────────────────────────────────────────────────

async function main() {
  // Validation registry
  const validatorRegistry = new ValidatorRegistry();
  validatorRegistry.register(CreateTaskCommand, CreateTaskValidator);

  const builder = DotpressApplication.createBuilder();
  builder.useHttpAdapter(expressAdapter());

  // Plugins
  builder.use(new CorsPlugin());
  builder.use(auth());
  builder.use(swagger({
    title: 'Task Manager API',
    version: '1.0.0',
    description: 'A full-featured task management API built with dotpress',
  }));
  builder.use(mediatr({
    handlers: [
      { requestType: CreateTaskCommand, handlerType: CreateTaskHandler },
      { requestType: CompleteTaskCommand, handlerType: CompleteTaskHandler },
      { requestType: DeleteTaskCommand, handlerType: DeleteTaskHandler },
      { requestType: GetTasksQuery, handlerType: GetTasksHandler },
      { requestType: GetTaskByIdQuery, handlerType: GetTaskByIdHandler },
    ],
    notificationHandlers: [
      { notificationType: TaskCreatedNotification, handlerType: LogTaskCreated },
      { notificationType: TaskCompletedNotification, handlerType: LogTaskCompleted },
    ],
    behaviors: { logging: true },
  }));
  builder.use(jobs({
    jobs: [{
      name: 'CleanupCompletedTasks',
      handler: async () => {
        const before = tasks.size;
        const now = Date.now();
        for (const [id, task] of tasks) {
          if (task.completedAt && now - new Date(task.completedAt).getTime() > 60000) {
            tasks.delete(id);
          }
        }
        const removed = before - tasks.size;
        if (removed > 0) console.log(`  [Job] Cleaned up ${removed} old completed task(s)`);
      },
      cron: '*/60 * * * * *', // every 60s
    }],
    pollIntervalMs: 30000,
  }));

  const app = await builder.build();

  // Force mediator initialization, then attach validation behavior
  const mediator = app.services.getRequiredService<IMediator>(MediatRToken);
  const handlerRegistry = app.services.getRequiredService<any>('HandlerRegistry');
  handlerRegistry.registerPipelineBehaviorInstance(
    new ValidationBehavior(validatorRegistry),
  );

  app.mapControllers();

  // Seed some data
  await mediator.send(new CreateTaskCommand('Set up project', 'Initialize the monorepo', 'user-1'));
  await mediator.send(new CreateTaskCommand('Write tests', 'Add unit and integration tests', 'user-1'));
  await mediator.send(new CreateTaskCommand('Deploy to staging', 'Push to staging environment', 'user-2'));

  const userToken = fakeJwt({ sub: 'user-1', name: 'Alice', email: 'alice@test.com', role: 'user' });
  const adminToken = fakeJwt({ sub: 'admin-1', name: 'Bob', email: 'bob@test.com', role: 'admin' });

  await app.run(3009);
  console.log(`
    Example 9: Full API Application
    ==================================
    Swagger Docs: http://localhost:3009/docs
    Health Check: http://localhost:3009/api/health

    Endpoints:
      GET    /api/tasks                  (public)
      GET    /api/tasks?status=todo      (filtered)
      GET    /api/tasks/:id              (public)
      POST   /api/tasks                  (auth required)
      POST   /api/tasks/:id/complete     (auth required)
      DELETE /api/tasks/:id              (admin only)

    Test tokens (use in Authorization: Bearer <token>):
      User:  ${userToken.slice(0, 40)}...
      Admin: ${adminToken.slice(0, 40)}...

    Quick test:
      curl http://localhost:3009/api/tasks
      curl http://localhost:3009/api/health
      curl -X POST -H "Content-Type: application/json" \\
           -H "Authorization: Bearer ${userToken}" \\
           -d '{"title":"New task","description":"From curl"}' \\
           http://localhost:3009/api/tasks

    Press Ctrl+C to stop.
  `);
}

main();
