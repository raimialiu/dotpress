import type { IDotpressPlugin, PluginRegistrationContext, PluginStartContext } from '@dotpress/core';
import type { JobDefinition } from './interfaces.js';
import { InMemoryJobStore } from './memory-store.js';
import { JobRunner } from './job-runner.js';

export interface JobsPluginOptions {
  jobs?: JobDefinition[];
  pollIntervalMs?: number;
}

export class JobsPlugin implements IDotpressPlugin {
  readonly name = '@dotpress/jobs';
  readonly version = '0.1.0';

  private runner?: JobRunner;
  private store = new InMemoryJobStore();

  constructor(private options: JobsPluginOptions = {}) {}

  onRegister(context: PluginRegistrationContext): void {
    this.runner = new JobRunner(this.store, context.logger, this.options.pollIntervalMs);

    if (this.options.jobs) {
      for (const job of this.options.jobs) {
        this.runner.register(job);
      }
    }

    context.services.addSingleton('JobRunner', () => this.runner!);
    context.services.addSingleton('JobStore', () => this.store);
  }

  async onStart(context: PluginStartContext): Promise<void> {
    this.runner?.start();
    context.logger.info('[Jobs] Background job runner started');
  }

  async onStop(): Promise<void> {
    this.runner?.stop();
  }
}

export function jobs(options?: JobsPluginOptions): JobsPlugin {
  return new JobsPlugin(options);
}
