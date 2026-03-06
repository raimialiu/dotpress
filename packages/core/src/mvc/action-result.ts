import type { IHttpResponse } from '../http/interfaces/http-response.interface.js';

export interface IActionResult {
  readonly statusCode: number;
  execute(response: IHttpResponse): void;
}

export abstract class ActionResult implements IActionResult {
  constructor(readonly statusCode: number, protected readonly body?: unknown) {}

  execute(response: IHttpResponse): void {
    response.status(this.statusCode);
    if (this.body !== undefined) {
      response.json(this.body);
    } else {
      response.send();
    }
  }
}

export class OkResult extends ActionResult {
  constructor(data?: unknown) {
    super(200, data !== undefined ? { success: true, data } : { success: true });
  }
}

export class CreatedResult extends ActionResult {
  constructor(data?: unknown, private readonly location?: string) {
    super(201, data !== undefined ? { success: true, data } : { success: true });
  }

  override execute(response: IHttpResponse): void {
    if (this.location) {
      response.header('Location', this.location);
    }
    super.execute(response);
  }
}

export class NoContentResult extends ActionResult {
  constructor() {
    super(204);
  }
}

export class BadRequestResult extends ActionResult {
  constructor(errors?: string | Array<{ code: string; message: string }>) {
    if (Array.isArray(errors)) {
      super(400, { success: false, errors });
    } else {
      super(400, { success: false, error: 'BadRequest', message: errors ?? 'Bad Request' });
    }
  }
}

export class UnauthorizedResult extends ActionResult {
  constructor(message?: string) {
    super(401, { success: false, error: 'Unauthorized', message: message ?? 'Unauthorized' });
  }
}

export class ForbiddenResult extends ActionResult {
  constructor(message?: string) {
    super(403, { success: false, error: 'Forbidden', message: message ?? 'Forbidden' });
  }
}

export class NotFoundResult extends ActionResult {
  constructor(message?: string) {
    super(404, { success: false, error: 'NotFound', message: message ?? 'Not Found' });
  }
}

export class ConflictResult extends ActionResult {
  constructor(message?: string) {
    super(409, { success: false, error: 'Conflict', message: message ?? 'Conflict' });
  }
}

export class UnprocessableEntityResult extends ActionResult {
  constructor(errors?: Array<{ code: string; message: string }>) {
    super(422, errors
      ? { success: false, error: 'UnprocessableEntity', errors }
      : { success: false, error: 'UnprocessableEntity', message: 'Unprocessable Entity' },
    );
  }
}

export class InternalServerErrorResult extends ActionResult {
  constructor(message?: string) {
    super(500, { success: false, error: 'InternalServerError', message: message ?? 'Internal Server Error' });
  }
}

export class StatusCodeResult extends ActionResult {
  constructor(statusCode: number, body?: unknown) {
    super(statusCode, body);
  }
}
