import type { IHttpContext } from '../http/interfaces/http-context.interface.js';
import type { IHttpRequest } from '../http/interfaces/http-request.interface.js';
import type { IHttpResponse } from '../http/interfaces/http-response.interface.js';
import type { IActionResult } from './action-result.js';
import {
  OkResult,
  CreatedResult,
  NoContentResult,
  BadRequestResult,
  UnauthorizedResult,
  ForbiddenResult,
  NotFoundResult,
  ConflictResult,
  UnprocessableEntityResult,
  InternalServerErrorResult,
  StatusCodeResult,
} from './action-result.js';
import { ErrorOr } from '../errors/error-or.js';
import { AppError, ErrorType } from '../errors/app-error.js';

export abstract class ControllerBase {
  private _httpContext!: IHttpContext;

  /** @internal — set by the framework during request handling */
  setHttpContext(ctx: IHttpContext): void {
    this._httpContext = ctx;
  }

  protected get HttpContext(): IHttpContext {
    return this._httpContext;
  }

  protected get Request(): IHttpRequest {
    return this._httpContext.request;
  }

  protected get Response(): IHttpResponse {
    return this._httpContext.response;
  }

  // --- Success Results ---

  protected Ok<T>(data?: T): IActionResult {
    return new OkResult(data);
  }

  protected Created<T>(data?: T, location?: string): IActionResult {
    return new CreatedResult(data, location);
  }

  protected NoContent(): IActionResult {
    return new NoContentResult();
  }

  // --- Error Results ---

  protected BadRequest(errors?: string | Array<{ code: string; message: string }>): IActionResult {
    return new BadRequestResult(errors);
  }

  protected Unauthorized(message?: string): IActionResult {
    return new UnauthorizedResult(message);
  }

  protected Forbidden(message?: string): IActionResult {
    return new ForbiddenResult(message);
  }

  protected NotFound(message?: string): IActionResult {
    return new NotFoundResult(message);
  }

  protected Conflict(message?: string): IActionResult {
    return new ConflictResult(message);
  }

  protected UnprocessableEntity(errors?: Array<{ code: string; message: string }>): IActionResult {
    return new UnprocessableEntityResult(errors);
  }

  protected InternalServerError(message?: string): IActionResult {
    return new InternalServerErrorResult(message);
  }

  protected StatusCode(code: number, body?: unknown): IActionResult {
    return new StatusCodeResult(code, body);
  }

  // --- Sentinel Helpers ---

  protected ValidationProblem(errors: AppError[]): IActionResult {
    return this.BadRequest(
      errors.map((e) => ({ code: e.code, message: e.description })),
    );
  }

  protected executeResult(result: IActionResult): void {
    result.execute(this.Response);
  }

  protected HandleException(error: unknown): IActionResult {
    if (error instanceof Error) {
      return this.InternalServerError(error.message);
    }
    return this.InternalServerError('An unexpected error occurred');
  }

  // --- ErrorOr Helpers ---

  protected FromErrorOr<T>(result: ErrorOr<T>): IActionResult {
    return result.match(
      (value) => new OkResult(value),
      (errors) => this.mapErrorToResult(errors[0]),
    );
  }

  protected CreatedFromErrorOr<T>(result: ErrorOr<T>, location?: string): IActionResult {
    return result.match(
      (value) => new CreatedResult(value, location),
      (errors) => this.mapErrorToResult(errors[0]),
    );
  }

  protected NoContentFromErrorOr<T>(result: ErrorOr<T>): IActionResult {
    return result.match(
      () => new NoContentResult(),
      (errors) => this.mapErrorToResult(errors[0]),
    );
  }

  protected Problem(error: AppError): IActionResult {
    return this.mapErrorToResult(error);
  }

  private mapErrorToResult(error: AppError): IActionResult {
    switch (error.type) {
      case ErrorType.Validation:
        return new BadRequestResult([{ code: error.code, message: error.description }]);
      case ErrorType.NotFound:
        return new NotFoundResult(error.description);
      case ErrorType.Conflict:
        return new ConflictResult(error.description);
      case ErrorType.Unauthorized:
        return new UnauthorizedResult(error.description);
      case ErrorType.Forbidden:
        return new ForbiddenResult(error.description);
      default:
        return new InternalServerErrorResult(error.description);
    }
  }
}
