import type { IRequest } from '../interfaces/request.interface.js';
import type { IPipelineBehavior, RequestHandlerDelegate } from '../interfaces/pipeline-behavior.interface.js';
import type { ILogger } from '@dotpress/core';

export interface PerformanceOptions {
  warningThresholdMs?: number;
}

export class PerformanceBehavior<TRequest extends IRequest<TResponse>, TResponse>
  implements IPipelineBehavior<TRequest, TResponse>
{
  private thresholdMs: number;

  constructor(options?: PerformanceOptions, private logger?: ILogger) {
    this.thresholdMs = options?.warningThresholdMs ?? 500;
  }

  async handle(request: TRequest, next: RequestHandlerDelegate<TResponse>): Promise<TResponse> {
    const start = performance.now();
    const result = await next();
    const elapsed = performance.now() - start;

    if (elapsed > this.thresholdMs) {
      const msg = `[MediatR] SLOW: ${request.constructor.name} took ${elapsed.toFixed(0)}ms (threshold: ${this.thresholdMs}ms)`;
      this.logger?.warn(msg) ?? console.warn(msg);
    }

    return result;
  }
}
