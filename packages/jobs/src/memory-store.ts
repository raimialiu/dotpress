import type { IJobStore, JobRecord } from './interfaces.js';

let idCounter = 0;

export class InMemoryJobStore implements IJobStore {
  private jobs: Map<string, JobRecord> = new Map();

  async create(job: Omit<JobRecord, 'id'>): Promise<JobRecord> {
    const id = `job-${++idCounter}`;
    const record: JobRecord = { ...job, id };
    this.jobs.set(id, record);
    return record;
  }

  async get(id: string): Promise<JobRecord | null> {
    return this.jobs.get(id) || null;
  }

  async update(id: string, updates: Partial<JobRecord>): Promise<void> {
    const existing = this.jobs.get(id);
    if (existing) {
      Object.assign(existing, updates);
    }
  }

  async getPending(): Promise<JobRecord[]> {
    const now = new Date();
    return Array.from(this.jobs.values()).filter(
      (j) =>
        j.status === 'pending' ||
        (j.status === 'retrying' && j.nextRetryAt && j.nextRetryAt <= now),
    );
  }

  async getByName(name: string): Promise<JobRecord[]> {
    return Array.from(this.jobs.values()).filter((j) => j.name === name);
  }
}
