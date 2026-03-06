import type { IEventStore, IProjection, StoredEvent } from './interfaces.js';

export class ProjectionEngine {
  private projections: IProjection[] = [];
  private positions: Map<string, number> = new Map();
  private running = false;
  private pollingInterval?: ReturnType<typeof setInterval>;

  constructor(
    private eventStore: IEventStore,
    private pollIntervalMs = 1000,
  ) {}

  register(projection: IProjection): void {
    this.projections.push(projection);
    this.positions.set(projection.name, 0);
  }

  async catchUp(): Promise<void> {
    for (const projection of this.projections) {
      const fromPosition = this.positions.get(projection.name) || 0;
      const events = await this.eventStore.getAllEvents(fromPosition);

      for (const event of events) {
        await projection.handle(event);
        this.positions.set(projection.name, event.position);
      }
    }
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.pollingInterval = setInterval(() => this.catchUp(), this.pollIntervalMs);
  }

  stop(): void {
    this.running = false;
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = undefined;
    }
  }
}
