import type { DomainEvent, StoredEvent, IEventStore } from './interfaces.js';

export class InMemoryEventStore implements IEventStore {
  private events: StoredEvent[] = [];
  private position = 0;

  async append(aggregateId: string, events: DomainEvent[], expectedVersion: number): Promise<void> {
    const existing = this.events.filter((e) => e.aggregateId === aggregateId);
    const currentVersion = existing.length > 0 ? Math.max(...existing.map((e) => e.version)) : 0;

    if (currentVersion !== expectedVersion) {
      throw new Error(
        `Concurrency conflict: expected version ${expectedVersion} but found ${currentVersion} for aggregate ${aggregateId}`,
      );
    }

    for (const event of events) {
      this.position++;
      const stored: StoredEvent = {
        ...event,
        id: `evt-${this.position}`,
        position: this.position,
      };
      this.events.push(stored);
    }
  }

  async getEvents(aggregateId: string, fromVersion = 0): Promise<StoredEvent[]> {
    return this.events.filter((e) => e.aggregateId === aggregateId && e.version > fromVersion);
  }

  async getAllEvents(fromPosition = 0): Promise<StoredEvent[]> {
    return this.events.filter((e) => e.position > fromPosition);
  }
}
