import type { IJobStore, JobDefinition, JobRecord, RetryPolicy } from './interfaces.js';
import type { ILogger } from '@dotpress/core';

export class JobRunner {
  private definitions: Map<string, JobDefinition> = new Map();
  private pollingInterval?: ReturnType<typeof setInterval>;
  private running = false;

  constructor(
    private store: IJobStore,
    private logger?: ILogger,
    private pollIntervalMs = 1000,
  ) {}

  register(definition: JobDefinition): void {
    this.definitions.set(definition.name, definition);
  }

  async enqueue(name: string, payload?: any): Promise<JobRecord> {
    const definition = this.definitions.get(name);
    const maxAttempts = definition?.retryPolicy?.maxAttempts ?? 1;

    return await this.store.create({
      name,
      payload,
      status: 'pending',
      attempts: 0,
      maxAttempts,
      createdAt: new Date(),
    });
  }

  async schedule(name: string, payload: any, scheduledAt: Date): Promise<JobRecord> {
    const definition = this.definitions.get(name);
    const maxAttempts = definition?.retryPolicy?.maxAttempts ?? 1;

    return await this.store.create({
      name,
      payload,
      status: 'pending',
      attempts: 0,
      maxAttempts,
      createdAt: new Date(),
      scheduledAt,
    });
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.pollingInterval = setInterval(() => this.poll(), this.pollIntervalMs);
    this.logger?.info('[Jobs] Runner started');
  }

  stop(): void {
    this.running = false;
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = undefined;
    }
    this.logger?.info('[Jobs] Runner stopped');
  }

  async poll(): Promise<void> {
    const pending = await this.store.getPending();
    for (const job of pending) {
      // Skip scheduled jobs that haven't reached their time yet
      if (job.scheduledAt && job.scheduledAt > new Date()) continue;
      await this.execute(job);
    }
  }

  async execute(job: JobRecord): Promise<void> {
    const definition = this.definitions.get(job.name);
    if (!definition) {
      this.logger?.warn(`[Jobs] No handler for job: ${job.name}`);
      await this.store.update(job.id, { status: 'failed', error: `No handler registered for: ${job.name}` });
      return;
    }

    const currentAttempt = job.attempts + 1;

    await this.store.update(job.id, {
      status: 'running',
      attempts: currentAttempt,
      startedAt: new Date(),
    });

    try {
      let result: any;
      if (definition.timeout) {
        result = await Promise.race([
          definition.handler(job.payload),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error(`Job timed out after ${definition.timeout}ms`)), definition.timeout),
          ),
        ]);
      } else {
        result = await definition.handler(job.payload);
      }

      await this.store.update(job.id, {
        status: 'completed',
        result,
        completedAt: new Date(),
      });
    } catch (err: any) {
      const retryPolicy = definition.retryPolicy;

      if (retryPolicy && currentAttempt < retryPolicy.maxAttempts) {
        const backoff = this.calculateBackoff(currentAttempt, retryPolicy);
        const nextRetryAt = new Date(Date.now() + backoff);

        await this.store.update(job.id, {
          status: 'retrying',
          error: err.message,
          nextRetryAt,
        });

        this.logger?.warn(`[Jobs] ${job.name} failed (attempt ${currentAttempt}), retrying at ${nextRetryAt.toISOString()}`);
      } else {
        await this.store.update(job.id, {
          status: 'failed',
          error: err.message,
          completedAt: new Date(),
        });

        this.logger?.error(`[Jobs] ${job.name} failed permanently after ${currentAttempt} attempts: ${err.message}`);
      }
    }
  }

  private calculateBackoff(attempt: number, policy: RetryPolicy): number {
    const base = policy.backoffMs || 1000;
    const multiplier = policy.backoffMultiplier || 2;
    const max = policy.maxBackoffMs || 30000;
    return Math.min(base * Math.pow(multiplier, attempt - 1), max);
  }
}
