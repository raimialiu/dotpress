# @dotpress/jobs

Temporal-inspired background job processing plugin for Dotpress. Schedule recurring jobs, one-time tasks, and cron-based workflows.

## Installation

```bash
npm install @dotpress/jobs @dotpress/core
```

## Usage

```typescript
import { jobs, JobRunner } from '@dotpress/jobs';

builder.use(jobs({
  jobs: [{
    name: 'send-report',
    handler: async (payload: { reportId: string }) => {
      await reportService.generateAndSend(payload.reportId);
    },
    retryPolicy: { maxAttempts: 3, backoffMs: 1_000 },
  }],
}));

const app = await builder.build();
const runner = app.services.getRequiredService<JobRunner>('JobRunner');

// Queue immediately.
await runner.enqueue('send-report', { reportId: 'weekly' });

// Or queue for a specific time.
await runner.schedule(
  'send-report',
  { reportId: 'monthly' },
  new Date(Date.now() + 5 * 60_000),
);
```

## License

MIT
