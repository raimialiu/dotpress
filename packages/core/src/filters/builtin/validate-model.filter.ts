import type { IAsyncActionFilter, ActionExecutingContext, ActionExecutedContext } from '../interfaces/action-filter.interface.js';
import { BadRequestResult } from '../../mvc/action-result.js';

export class ValidateModelFilter implements IAsyncActionFilter {
  async onActionExecutionAsync(
    context: ActionExecutingContext,
    next: () => Promise<ActionExecutedContext>,
  ): Promise<void> {
    const body = context.httpContext.request.body;

    // If there's a body and it has a validate() method, invoke it
    if (body && typeof (body as any).validate === 'function') {
      const errors = (body as any).validate();
      if (errors && (Array.isArray(errors) ? errors.length > 0 : Object.keys(errors).length > 0)) {
        context.result = new BadRequestResult(errors);
        return;
      }
    }

    await next();
  }
}
