export interface IRequest<TResponse = void> {
  readonly _responseType?: TResponse;
}

export interface IBaseRequest extends IRequest<void> {}

export type RequestResponse<TRequest> = TRequest extends IRequest<infer TResponse>
  ? TResponse
  : never;

export abstract class Request<TResponse = void> implements IRequest<TResponse> {
  readonly _responseType?: TResponse;
}
