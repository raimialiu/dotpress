export interface IOptions<T> {
  readonly value: T;
}

export class Options<T> implements IOptions<T> {
  constructor(readonly value: T) {}
}
