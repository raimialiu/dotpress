import { IRequest, Request } from './request.interface.js';

export interface IQuery<TResponse = void> extends IRequest<TResponse> {
  readonly _queryMarker?: never;
}

export abstract class Query<TResponse = void> extends Request<TResponse> implements IQuery<TResponse> {
  readonly _queryMarker?: never;
}
