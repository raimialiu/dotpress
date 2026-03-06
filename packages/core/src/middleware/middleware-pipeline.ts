import type { IHttpContext } from '../http/interfaces/http-context.interface.js';
import type { MiddlewareFunction } from './middleware.interface.js';

export class MiddlewarePipeline {
  private middlewares: MiddlewareFunction[] = [];

  use(middleware: MiddlewareFunction): void {
    this.middlewares.push(middleware);
  }

  build(): (ctx: IHttpContext) => Promise<void> {
    const chain = this.middlewares;
    return (ctx: IHttpContext) => {
      let index = -1;
      const dispatch = (i: number): Promise<void> => {
        if (i <= index) {
          return Promise.reject(new Error('next() called multiple times'));
        }
        index = i;
        const fn = chain[i];
        if (!fn) return Promise.resolve();
        return fn(ctx, () => dispatch(i + 1));
      };
      return dispatch(0);
    };
  }
}
