export interface DomainEvent {
  eventType: string;
  aggregateId: string;
  data: any;
  version: number;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export interface StoredEvent extends DomainEvent {
  id: string;
  position: number;
}

export interface IEventStore {
  append(aggregateId: string, events: DomainEvent[], expectedVersion: number): Promise<void>;
  getEvents(aggregateId: string, fromVersion?: number): Promise<StoredEvent[]>;
  getAllEvents(fromPosition?: number): Promise<StoredEvent[]>;
}

export interface Snapshot {
  aggregateId: string;
  version: number;
  state: any;
  timestamp: Date;
}

export interface ISnapshotStore {
  save(snapshot: Snapshot): Promise<void>;
  get(aggregateId: string): Promise<Snapshot | null>;
}

export interface IProjection {
  readonly name: string;
  handle(event: StoredEvent): Promise<void>;
}
