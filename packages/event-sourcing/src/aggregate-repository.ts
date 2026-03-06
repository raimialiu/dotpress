import type { IEventStore, ISnapshotStore } from './interfaces.js';
import { AggregateRoot } from './aggregate-root.js';

export class AggregateRepository<T extends AggregateRoot> {
  constructor(
    private AggregateClass: new () => T,
    private eventStore: IEventStore,
    private snapshotStore?: ISnapshotStore,
    private snapshotInterval = 100,
  ) {}

  async load(aggregateId: string): Promise<T | null> {
    const aggregate = new this.AggregateClass();
    let fromVersion = 0;

    // Try loading from snapshot
    if (this.snapshotStore) {
      const snapshot = await this.snapshotStore.get(aggregateId);
      if (snapshot) {
        Object.assign(aggregate, snapshot.state);
        fromVersion = snapshot.version;
      }
    }

    const events = await this.eventStore.getEvents(aggregateId, fromVersion);
    if (events.length === 0 && fromVersion === 0) return null;

    aggregate.loadFromHistory(events);
    return aggregate;
  }

  async save(aggregate: T): Promise<void> {
    const uncommitted = aggregate.uncommittedEvents;
    if (uncommitted.length === 0) return;

    const expectedVersion = aggregate.version - uncommitted.length;
    await this.eventStore.append(aggregate.id, [...uncommitted], expectedVersion);

    // Save snapshot if threshold reached
    if (this.snapshotStore && aggregate.version % this.snapshotInterval === 0) {
      await this.snapshotStore.save({
        aggregateId: aggregate.id,
        version: aggregate.version,
        state: this.getState(aggregate),
        timestamp: new Date(),
      });
    }

    aggregate.clearUncommittedEvents();
  }

  private getState(aggregate: T): any {
    const state: any = {};
    for (const key of Object.keys(aggregate)) {
      if (!key.startsWith('_uncommitted')) {
        state[key] = (aggregate as any)[key];
      }
    }
    return state;
  }
}
