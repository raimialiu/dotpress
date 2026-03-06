import type { IRequest } from './request.interface.js';

export type RequestHandlerDelegate<TResponse> = () => Promise<TResponse>;

export interface IPipelineBehavior<TRequest extends IRequest<TResponse>, TResponse> {
  handle(request: TRequest, next: RequestHandlerDelegate<TResponse>): Promise<TResponse>;
}

export interface IGenericPipelineBehavior extends IPipelineBehavior<any, any> {}

export type PipelineBehaviorConstructor<TRequest extends IRequest<TResponse>, TResponse> =
  new (...args: any[]) => IPipelineBehavior<TRequest, TResponse>;
