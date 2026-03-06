import type {
  IActionFilter,
  IAsyncActionFilter,
  ActionExecutingContext,
  ActionExecutedContext,
} from './interfaces/action-filter.interface.js';
import type { FilterMetadata } from './filter.decorators.js';
import type { IServiceProvider } from '../di/interfaces/service-provider.interface.js';

type AnyFilter = IActionFilter | IAsyncActionFilter;

function isAsyncFilter(filter: AnyFilter): filter is IAsyncActionFilter {
  return 'onActionExecutionAsync' in filter;
}

function instantiateFilter(metadata: FilterMetadata, services: IServiceProvider): AnyFilter {
  if (typeof metadata.filter === 'function') {
    // It's a constructor — try to resolve from DI first, otherwise new it up
    const cls = metadata.filter as new (...args: any[]) => AnyFilter;
    try {
      const instance = services.getService<AnyFilter>(cls.name);
      if (instance) return instance;
    } catch {
      // ignore
    }
    return new cls(...metadata.args);
  }
  // Already an instance
  return metadata.filter as AnyFilter;
}

export class FilterPipeline {
  static async execute(
    filters: FilterMetadata[],
    services: IServiceProvider,
    executingContext: ActionExecutingContext,
    action: () => Promise<unknown>,
  ): Promise<ActionExecutedContext> {
    const instances = filters.map((f) => instantiateFilter(f, services));

    const executedContext: ActionExecutedContext = {
      httpContext: executingContext.httpContext,
      controller: executingContext.controller,
      actionName: executingContext.actionName,
      exceptionHandled: false,
    };

    const executeChain = async (index: number): Promise<ActionExecutedContext> => {
      // Short-circuit if a filter set a result
      if (executingContext.result) {
        executedContext.result = executingContext.result;
        return executedContext;
      }

      if (index >= instances.length) {
        // Execute the action
        try {
          executedContext.result = await action();
        } catch (error: any) {
          executedContext.exception = error;
        }
        return executedContext;
      }

      const filter = instances[index];

      if (isAsyncFilter(filter)) {
        await filter.onActionExecutionAsync(executingContext, async () => {
          await executeChain(index + 1);
          return executedContext;
        });
        return executedContext;
      }

      // Sync filter
      const syncFilter = filter as IActionFilter;
      syncFilter.onActionExecuting(executingContext);

      if (executingContext.result) {
        executedContext.result = executingContext.result;
        return executedContext;
      }

      await executeChain(index + 1);

      syncFilter.onActionExecuted(executedContext);

      return executedContext;
    };

    return executeChain(0);
  }
}
