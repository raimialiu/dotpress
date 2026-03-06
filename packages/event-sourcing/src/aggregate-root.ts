import type { DomainEvent } from './interfaces.js';

export abstract class AggregateRoot {
  private _uncommittedEvents: DomainEvent[] = [];
  private _version = 0;

  get id(): string {
    return (this as any)._id || '';
  }

  protected set id(value: string) {
    (this as any)._id = value;
  }

  get version(): number {
    return this._version;
  }

  get uncommittedEvents(): ReadonlyArray<DomainEvent> {
    return this._uncommittedEvents;
  }

  protected apply(eventType: string, data: any): void {
    const event: DomainEvent = {
      eventType,
      aggregateId: this.id,
      data,
      version: this._version + 1,
      timestamp: new Date(),
    };

    this.applyEvent(event);
    this._uncommittedEvents.push(event);
  }

  loadFromHistory(events: DomainEvent[]): void {
    for (const event of events) {
      this.applyEvent(event);
    }
  }

  clearUncommittedEvents(): void {
    this._uncommittedEvents = [];
  }

  private applyEvent(event: DomainEvent): void {
    const handlerName = `on${event.eventType}`;
    const handler = (this as any)[handlerName];
    if (typeof handler === 'function') {
      handler.call(this, event.data);
    }
    this._version = event.version;
  }
}
