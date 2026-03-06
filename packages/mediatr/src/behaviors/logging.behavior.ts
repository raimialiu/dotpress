import type { IRequest } from '../interfaces/request.interface.js';
import type { IPipelineBehavior, RequestHandlerDelegate } from '../interfaces/pipeline-behavior.interface.js';
import type { ILogger } from '@dotpress/core';

export class LoggingBehavior<TRequest extends IRequest<TResponse>, TResponse>
  implements IPipelineBehavior<TRequest, TResponse>
{
  constructor(private logger?: ILogger) {}

  async handle(request: TRequest, next: RequestHandlerDelegate<TResponse>): Promise<TResponse> {
    const name = request.constructor.name;
    const log = this.logger ?? console;

    log.info(`[MediatR] Handling ${name}`);

    try {
      const result = await next();
      log.info(`[MediatR] Handled ${name}`);
      return result;
    } catch (error: any) {
      (log as any).error?.(`[MediatR] Error handling ${name}: ${error.message}`) ??
        console.error(`[MediatR] Error handling ${name}: ${error.message}`);
      throw error;
    }
  }
}
