import { describe, it, expect, vi } from 'vitest';
import { JobRunner } from '../job-runner.js';
import { InMemoryJobStore } from '../memory-store.js';

describe('InMemoryJobStore', () => {
  it('should create and retrieve jobs', async () => {
    const store = new InMemoryJobStore();
    const job = await store.create({
      name: 'test-job',
      payload: { data: 1 },
      status: 'pending',
      attempts: 0,
      maxAttempts: 3,
      createdAt: new Date(),
    });

    expect(job.id).toBeDefined();
    expect(job.name).toBe('test-job');

    const fetched = await store.get(job.id);
    expect(fetched).not.toBeNull();
    expect(fetched!.name).toBe('test-job');
  });

  it('should get pending jobs', async () => {
    const store = new InMemoryJobStore();
    await store.create({ name: 'j1', payload: null, status: 'pending', attempts: 0, maxAttempts: 1, createdAt: new Date() });
    await store.create({ name: 'j2', payload: null, status: 'completed', attempts: 1, maxAttempts: 1, createdAt: new Date() });
    await store.create({ name: 'j3', payload: null, status: 'pending', attempts: 0, maxAttempts: 1, createdAt: new Date() });

    const pending = await store.getPending();
    expect(pending).toHaveLength(2);
  });
});

describe('JobRunner', () => {
  it('should execute a simple job', async () => {
    const store = new InMemoryJobStore();
    const runner = new JobRunner(store);

    const handler = vi.fn().mockResolvedValue('done');
    runner.register({ name: 'greet', handler });

    const job = await runner.enqueue('greet', { name: 'Alice' });
    await runner.execute(job);

    expect(handler).toHaveBeenCalledWith({ name: 'Alice' });

    const updated = await store.get(job.id);
    expect(updated!.status).toBe('completed');
    expect(updated!.result).toBe('done');
  });

  it('should retry on failure', async () => {
    const store = new InMemoryJobStore();
    const runner = new JobRunner(store);

    let callCount = 0;
    runner.register({
      name: 'flaky',
      handler: async () => {
        callCount++;
        if (callCount < 3) throw new Error('flaky');
        return 'ok';
      },
      retryPolicy: { maxAttempts: 3, backoffMs: 10 },
    });

    const job = await runner.enqueue('flaky');

    // First attempt — fails, goes to retrying
    await runner.execute(job);
    let record = await store.get(job.id);
    expect(record!.status).toBe('retrying');

    // Second attempt — fails, still retrying
    await runner.execute(record!);
    record = await store.get(job.id);
    expect(record!.status).toBe('retrying');

    // Third attempt — succeeds
    await runner.execute(record!);
    record = await store.get(job.id);
    expect(record!.status).toBe('completed');
    expect(record!.result).toBe('ok');
  });

  it('should fail permanently after max retries', async () => {
    const store = new InMemoryJobStore();
    const runner = new JobRunner(store);

    runner.register({
      name: 'always-fail',
      handler: async () => { throw new Error('nope'); },
      retryPolicy: { maxAttempts: 2, backoffMs: 10 },
    });

    const job = await runner.enqueue('always-fail');

    await runner.execute(job);
    let record = await store.get(job.id);
    expect(record!.status).toBe('retrying');

    await runner.execute(record!);
    record = await store.get(job.id);
    expect(record!.status).toBe('failed');
    expect(record!.error).toBe('nope');
  });

  it('should fail job with no handler', async () => {
    const store = new InMemoryJobStore();
    const runner = new JobRunner(store);

    const job = await runner.enqueue('nonexistent');
    await runner.execute(job);

    const record = await store.get(job.id);
    expect(record!.status).toBe('failed');
  });

  it('should poll and execute pending jobs', async () => {
    const store = new InMemoryJobStore();
    const runner = new JobRunner(store);

    const results: string[] = [];
    runner.register({
      name: 'collect',
      handler: async (payload: { val: string }) => {
        results.push(payload.val);
        return payload.val;
      },
    });

    await runner.enqueue('collect', { val: 'a' });
    await runner.enqueue('collect', { val: 'b' });

    await runner.poll();

    expect(results).toEqual(['a', 'b']);
  });
});
