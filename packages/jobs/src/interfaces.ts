export type JobStatus = 'pending' | 'running' | 'completed' | 'failed' | 'retrying' | 'cancelled';

export interface JobDefinition {
  name: string;
  handler: (payload: any) => Promise<any>;
  retryPolicy?: RetryPolicy;
  cron?: string;
  timeout?: number;
}

export interface RetryPolicy {
  maxAttempts: number;
  backoffMs?: number;
  backoffMultiplier?: number;
  maxBackoffMs?: number;
}

export interface JobRecord {
  id: string;
  name: string;
  payload: any;
  status: JobStatus;
  result?: any;
  error?: string;
  attempts: number;
  maxAttempts: number;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  nextRetryAt?: Date;
  scheduledAt?: Date;
}

export interface IJobStore {
  create(job: Omit<JobRecord, 'id'>): Promise<JobRecord>;
  get(id: string): Promise<JobRecord | null>;
  update(id: string, updates: Partial<JobRecord>): Promise<void>;
  getPending(): Promise<JobRecord[]>;
  getByName(name: string): Promise<JobRecord[]>;
}
