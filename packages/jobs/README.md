# @dotpress/jobs

Temporal-inspired background job processing plugin for Dotpress. Schedule recurring jobs, one-time tasks, and cron-based workflows.

## Installation

```bash
npm install @dotpress/jobs @dotpress/core
```

## Usage

```typescript
import { jobs } from '@dotpress/jobs';

builder.use(jobs());

// Define a job
class SendReportJob {
  async execute() {
    await reportService.generateAndSend();
  }
}

// Schedule it
app.scheduleJob(SendReportJob, {
  cron: '0 9 * * MON',  // Every Monday at 9am
  name: 'weekly-report',
});

// Or run once after a delay
app.enqueueJob(SendReportJob, { delay: '5m' });
```

## License

MIT
