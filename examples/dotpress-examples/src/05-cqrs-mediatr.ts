/**
 * Example 5: CQRS with MediatR
 *
 * Shows the mediator pattern for separating commands (writes) from
 * queries (reads), plus notifications (events) and pipeline behaviors.
 */
import 'reflect-metadata';
import {
  DotpressApplication,
  Controller,
  ControllerBase,
  Get,
  Post,
  FromBody,
  FromRoute,
  FromServices,
} from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';
import {
  mediatr,
  MediatRToken,
  Command,
  Query,
  Notification,
  type IMediator,
  type ICommandHandler,
  type IQueryHandler,
  type INotificationHandler,
} from '@dotpress/mediatr';

// ─── Domain ──────────────────────────────────────────────────────────

interface Article {
  id: string;
  title: string;
  content: string;
  authorId: string;
  createdAt: string;
}

const articles: Map<string, Article> = new Map();
let nextId = 1;

// ─── Commands ────────────────────────────────────────────────────────

class CreateArticleCommand extends Command<Article> {
  constructor(
    public readonly title: string,
    public readonly content: string,
    public readonly authorId: string,
  ) { super(); }
}

class DeleteArticleCommand extends Command<void> {
  constructor(public readonly id: string) { super(); }
}

// ─── Queries ─────────────────────────────────────────────────────────

class GetArticlesQuery extends Query<Article[]> {
  constructor(public readonly authorId?: string) { super(); }
}

class GetArticleByIdQuery extends Query<Article | null> {
  constructor(public readonly id: string) { super(); }
}

// ─── Notifications (events) ──────────────────────────────────────────

class ArticleCreatedNotification extends Notification {
  constructor(
    public readonly articleId: string,
    public readonly title: string,
  ) { super(); }
}

// ─── Handlers ────────────────────────────────────────────────────────

class CreateArticleHandler implements ICommandHandler<CreateArticleCommand, Article> {
  async handle(cmd: CreateArticleCommand): Promise<Article> {
    const article: Article = {
      id: String(nextId++),
      title: cmd.title,
      content: cmd.content,
      authorId: cmd.authorId,
      createdAt: new Date().toISOString(),
    };
    articles.set(article.id, article);
    return article;
  }
}

class DeleteArticleHandler implements ICommandHandler<DeleteArticleCommand, void> {
  async handle(cmd: DeleteArticleCommand): Promise<void> {
    articles.delete(cmd.id);
  }
}

class GetArticlesHandler implements IQueryHandler<GetArticlesQuery, Article[]> {
  async handle(query: GetArticlesQuery): Promise<Article[]> {
    let items = Array.from(articles.values());
    if (query.authorId) {
      items = items.filter((a) => a.authorId === query.authorId);
    }
    return items;
  }
}

class GetArticleByIdHandler implements IQueryHandler<GetArticleByIdQuery, Article | null> {
  async handle(query: GetArticleByIdQuery): Promise<Article | null> {
    return articles.get(query.id) ?? null;
  }
}

// Multiple handlers can subscribe to the same notification
class LogArticleCreated implements INotificationHandler<ArticleCreatedNotification> {
  async handle(n: ArticleCreatedNotification): Promise<void> {
    console.log(`  [Log] Article created: "${n.title}" (${n.articleId})`);
  }
}

class AnalyticsArticleCreated implements INotificationHandler<ArticleCreatedNotification> {
  async handle(n: ArticleCreatedNotification): Promise<void> {
    console.log(`  [Analytics] Tracking new article: ${n.articleId}`);
  }
}

// ─── Controller ──────────────────────────────────────────────────────

@Controller('/api/articles')
class ArticleController extends ControllerBase {
  @Get()
  async getAll(@FromServices(MediatRToken) mediator: IMediator) {
    const authorId = this.Request.query.authorId as string | undefined;
    const articles = await mediator.send(new GetArticlesQuery(authorId));
    return this.Ok(articles);
  }

  @Get('/:id')
  async getById(
    @FromRoute('id') id: string,
    @FromServices(MediatRToken) mediator: IMediator,
  ) {
    const article = await mediator.send(new GetArticleByIdQuery(id));
    if (!article) return this.NotFound(`Article ${id} not found`);
    return this.Ok(article);
  }

  @Post()
  async create(
    @FromBody() body: { title: string; content: string; authorId: string },
    @FromServices(MediatRToken) mediator: IMediator,
  ) {
    const article = await mediator.send(
      new CreateArticleCommand(body.title, body.content, body.authorId),
    );

    // Publish notification — all subscribers are called
    await mediator.publish(new ArticleCreatedNotification(article.id, article.title));

    return this.Created(article, `/api/articles/${article.id}`);
  }
}

// ─── Bootstrap ───────────────────────────────────────────────────────

async function main() {
  const builder = DotpressApplication.createBuilder();
  builder.useHttpAdapter(expressAdapter());

  builder.use(mediatr({
    handlers: [
      { requestType: CreateArticleCommand, handlerType: CreateArticleHandler },
      { requestType: DeleteArticleCommand, handlerType: DeleteArticleHandler },
      { requestType: GetArticlesQuery, handlerType: GetArticlesHandler },
      { requestType: GetArticleByIdQuery, handlerType: GetArticleByIdHandler },
    ],
    notificationHandlers: [
      { notificationType: ArticleCreatedNotification, handlerType: LogArticleCreated },
      { notificationType: ArticleCreatedNotification, handlerType: AnalyticsArticleCreated },
    ],
    behaviors: {
      logging: true,
    },
  }));

  const app = await builder.build();
  app.mapControllers();

  await app.run(3005);
  console.log(`
    Example 5: CQRS with MediatR
    ===============================
    Endpoints:
      GET  http://localhost:3005/api/articles
      GET  http://localhost:3005/api/articles?authorId=user-1
      GET  http://localhost:3005/api/articles/:id
      POST http://localhost:3005/api/articles    { "title": "...", "content": "...", "authorId": "user-1" }

    When you POST, watch the console for notification handlers firing.
    Press Ctrl+C to stop.
  `);
}

main();
