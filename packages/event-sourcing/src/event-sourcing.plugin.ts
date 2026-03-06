import type { IDotpressPlugin, PluginRegistrationContext, PluginStartContext } from '@dotpress/core';
import type { IEventStore, ISnapshotStore, IProjection } from './interfaces.js';
import { InMemoryEventStore } from './memory-event-store.js';
import { InMemorySnapshotStore } from './memory-snapshot-store.js';
import { ProjectionEngine } from './projection-engine.js';

export interface EventSourcingPluginOptions {
  eventStore?: IEventStore;
  snapshotStore?: ISnapshotStore;
  projections?: IProjection[];
  pollIntervalMs?: number;
}

export class EventSourcingPlugin implements IDotpressPlugin {
  readonly name = '@dotpress/event-sourcing';
  readonly version = '0.1.0';

  private eventStore: IEventStore;
  private snapshotStore: ISnapshotStore;
  private projectionEngine?: ProjectionEngine;

  constructor(private options: EventSourcingPluginOptions = {}) {
    this.eventStore = options.eventStore || new InMemoryEventStore();
    this.snapshotStore = options.snapshotStore || new InMemorySnapshotStore();
  }

  onRegister(context: PluginRegistrationContext): void {
    context.services.addSingleton('EventStore', () => this.eventStore);
    context.services.addSingleton('SnapshotStore', () => this.snapshotStore);

    if (this.options.projections?.length) {
      this.projectionEngine = new ProjectionEngine(this.eventStore, this.options.pollIntervalMs);
      for (const projection of this.options.projections) {
        this.projectionEngine.register(projection);
      }
      context.services.addSingleton('ProjectionEngine', () => this.projectionEngine!);
    }
  }

  async onStart(context: PluginStartContext): Promise<void> {
    if (this.projectionEngine) {
      await this.projectionEngine.catchUp();
      this.projectionEngine.start();
      context.logger.info('[EventSourcing] Projection engine started');
    }
  }

  async onStop(): Promise<void> {
    this.projectionEngine?.stop();
  }
}

export function eventSourcing(options?: EventSourcingPluginOptions): EventSourcingPlugin {
  return new EventSourcingPlugin(options);
}
