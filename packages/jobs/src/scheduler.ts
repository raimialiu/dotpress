export interface CronSchedule {
  expression: string;
  getNextRun(from?: Date): Date;
}

export function parseCron(expression: string): CronSchedule {
  // Simple cron parser supporting: seconds(opt) minutes hours dayOfMonth month dayOfWeek
  // For now, support a subset: "*/N * * * *" (every N minutes), etc.
  const parts = expression.trim().split(/\s+/);

  return {
    expression,
    getNextRun(from?: Date): Date {
      const now = from || new Date();
      const next = new Date(now);

      if (parts.length >= 5) {
        const minutePart = parts[0];
        const hourPart = parts[1];

        if (minutePart.startsWith('*/')) {
          const interval = parseInt(minutePart.slice(2), 10);
          const currentMinute = now.getMinutes();
          const nextMinute = Math.ceil((currentMinute + 1) / interval) * interval;
          next.setMinutes(nextMinute, 0, 0);
          if (next <= now) {
            next.setMinutes(next.getMinutes() + interval);
          }
        } else if (minutePart !== '*') {
          const targetMinute = parseInt(minutePart, 10);
          next.setMinutes(targetMinute, 0, 0);
          if (next <= now) {
            next.setHours(next.getHours() + 1);
          }
        }

        if (hourPart.startsWith('*/')) {
          const interval = parseInt(hourPart.slice(2), 10);
          const currentHour = now.getHours();
          const nextHour = Math.ceil((currentHour + 1) / interval) * interval;
          next.setHours(nextHour, 0, 0, 0);
          if (next <= now) {
            next.setHours(next.getHours() + interval);
          }
        }
      }

      // Ensure next is always in the future
      if (next <= now) {
        next.setMinutes(next.getMinutes() + 1);
      }

      return next;
    },
  };
}
