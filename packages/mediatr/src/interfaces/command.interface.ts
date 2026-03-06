import { IRequest, Request } from './request.interface.js';

export interface ICommand<TResponse = void> extends IRequest<TResponse> {
  readonly _commandMarker?: never;
}

export interface ICommandBase extends ICommand<void> {}

export abstract class Command<TResponse = void> extends Request<TResponse> implements ICommand<TResponse> {
  readonly _commandMarker?: never;
}
