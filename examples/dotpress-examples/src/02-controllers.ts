/**
 * Example 2: Controllers & Routing
 *
 * Shows how to use decorated controller classes with:
 *  - @Controller, @Get, @Post, @Put, @Delete
 *  - @FromBody, @FromRoute, @FromQuery
 *  - ControllerBase action results (Ok, Created, NotFound, etc.)
 */
import 'reflect-metadata';
import {
  DotpressApplication,
  Controller,
  ControllerBase,
  Get,
  Post,
  Put,
  Delete,
  FromBody,
  FromRoute,
  FromQuery,
} from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';

// ─── In-memory data store ────────────────────────────────────────────

interface Todo {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

const todos: Map<string, Todo> = new Map();
let nextId = 1;

// ─── Controller ──────────────────────────────────────────────────────

@Controller('/api/todos')
class TodoController extends ControllerBase {
  @Get()
  getAll(@FromQuery('completed') completedFilter?: string) {
    let items = Array.from(todos.values());

    if (completedFilter !== undefined) {
      const isCompleted = completedFilter === 'true';
      items = items.filter((t) => t.completed === isCompleted);
    }

    return this.Ok(items);
  }

  @Get('/:id')
  getById(@FromRoute('id') id: string) {
    const todo = todos.get(id);
    if (!todo) {
      return this.NotFound(`Todo ${id} not found`);
    }
    return this.Ok(todo);
  }

  @Post()
  create(@FromBody() body: { title: string }) {
    const id = String(nextId++);
    const todo: Todo = {
      id,
      title: body.title,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    todos.set(id, todo);
    return this.Created(todo, `/api/todos/${id}`);
  }

  @Put('/:id')
  update(@FromRoute('id') id: string, @FromBody() body: { title?: string; completed?: boolean }) {
    const todo = todos.get(id);
    if (!todo) {
      return this.NotFound(`Todo ${id} not found`);
    }
    if (body.title !== undefined) todo.title = body.title;
    if (body.completed !== undefined) todo.completed = body.completed;
    return this.Ok(todo);
  }

  @Delete('/:id')
  delete(@FromRoute('id') id: string) {
    if (!todos.has(id)) {
      return this.NotFound(`Todo ${id} not found`);
    }
    todos.delete(id);
    return this.NoContent();
  }
}

// ─── A second controller to show multi-controller support ────────────

@Controller('/api/status')
class StatusController extends ControllerBase {
  @Get()
  getStatus() {
    return this.Ok({
      service: 'todo-api',
      todoCount: todos.size,
      uptime: process.uptime(),
    });
  }
}

// ─── Bootstrap ───────────────────────────────────────────────────────

async function main() {
  const builder = DotpressApplication.createBuilder();
  builder.useHttpAdapter(expressAdapter());

  const app = await builder.build();
  app.mapControllers();

  await app.run(3002);
  console.log(`
    Example 2: Controllers & Routing
    ==================================
    Endpoints:
      GET    http://localhost:3002/api/todos
      GET    http://localhost:3002/api/todos?completed=true
      GET    http://localhost:3002/api/todos/:id
      POST   http://localhost:3002/api/todos          { "title": "..." }
      PUT    http://localhost:3002/api/todos/:id       { "completed": true }
      DELETE http://localhost:3002/api/todos/:id
      GET    http://localhost:3002/api/status

    Press Ctrl+C to stop.
  `);
}

main();
