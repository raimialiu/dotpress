// Interfaces
export type { DomainEvent, StoredEvent, IEventStore, Snapshot, ISnapshotStore, IProjection } from './interfaces.js';

// Aggregate
export { AggregateRoot } from './aggregate-root.js';
export { AggregateRepository } from './aggregate-repository.js';

// Stores
export { InMemoryEventStore } from './memory-event-store.js';
export { InMemorySnapshotStore } from './memory-snapshot-store.js';

// Projections
export { ProjectionEngine } from './projection-engine.js';

// Plugin
export { EventSourcingPlugin, eventSourcing, type EventSourcingPluginOptions } from './event-sourcing.plugin.js';
