import type { IHttpContext } from '../../http/interfaces/http-context.interface.js';

export interface ActionExecutingContext {
  readonly httpContext: IHttpContext;
  readonly controller: any;
  readonly actionName: string;
  actionArguments: Record<string, unknown>;
  result?: any;
}

export interface ActionExecutedContext {
  readonly httpContext: IHttpContext;
  readonly controller: any;
  readonly actionName: string;
  result?: any;
  exception?: Error;
  exceptionHandled: boolean;
}

export interface IActionFilter {
  onActionExecuting(context: ActionExecutingContext): void;
  onActionExecuted(context: ActionExecutedContext): void;
}

export interface IAsyncActionFilter {
  onActionExecutionAsync(
    context: ActionExecutingContext,
    next: () => Promise<ActionExecutedContext>,
  ): Promise<void>;
}
