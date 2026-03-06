import type { IAsyncActionFilter, ActionExecutingContext, ActionExecutedContext } from '../interfaces/action-filter.interface.js';

export class LoggingFilter implements IAsyncActionFilter {
  async onActionExecutionAsync(
    context: ActionExecutingContext,
    next: () => Promise<ActionExecutedContext>,
  ): Promise<void> {
    const start = Date.now();
    const { method, path } = context.httpContext.request;

    console.log(`[REQ] ${method} ${path} → ${context.controller.constructor.name}.${context.actionName}`);

    const result = await next();
    const duration = Date.now() - start;

    if (result.exception && !result.exceptionHandled) {
      console.error(`[ERR] ${method} ${path} → ${result.exception.message} (${duration}ms)`);
    } else {
      console.log(`[RES] ${method} ${path} → ${duration}ms`);
    }
  }
}
