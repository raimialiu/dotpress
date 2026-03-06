export class InjectionToken<T> {
  private readonly _brand: T | undefined;
  readonly description: string;

  constructor(description: string) {
    this.description = description;
  }

  toString(): string {
    return `InjectionToken(${this.description})`;
  }
}
