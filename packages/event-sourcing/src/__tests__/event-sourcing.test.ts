import { describe, it, expect } from 'vitest';
import { AggregateRoot } from '../aggregate-root.js';
import { InMemoryEventStore } from '../memory-event-store.js';
import { AggregateRepository } from '../aggregate-repository.js';
import { ProjectionEngine } from '../projection-engine.js';
import type { IProjection, StoredEvent } from '../interfaces.js';

class BankAccount extends AggregateRoot {
  balance = 0;
  owner = '';

  static create(id: string, owner: string): BankAccount {
    const account = new BankAccount();
    account.id = id;
    account.apply('AccountCreated', { owner });
    return account;
  }

  deposit(amount: number): void {
    if (amount <= 0) throw new Error('Amount must be positive');
    this.apply('MoneyDeposited', { amount });
  }

  withdraw(amount: number): void {
    if (amount > this.balance) throw new Error('Insufficient funds');
    this.apply('MoneyWithdrawn', { amount });
  }

  onAccountCreated(data: { owner: string }) {
    this.owner = data.owner;
  }

  onMoneyDeposited(data: { amount: number }) {
    this.balance += data.amount;
  }

  onMoneyWithdrawn(data: { amount: number }) {
    this.balance -= data.amount;
  }
}

describe('AggregateRoot', () => {
  it('should apply events and track state', () => {
    const account = BankAccount.create('acc-1', 'Alice');
    account.deposit(100);
    account.deposit(50);
    account.withdraw(30);

    expect(account.owner).toBe('Alice');
    expect(account.balance).toBe(120);
    expect(account.version).toBe(4);
    expect(account.uncommittedEvents).toHaveLength(4);
  });

  it('should load from history', () => {
    const account = new BankAccount();
    account.loadFromHistory([
      { eventType: 'AccountCreated', aggregateId: 'acc-1', data: { owner: 'Bob' }, version: 1, timestamp: new Date() },
      { eventType: 'MoneyDeposited', aggregateId: 'acc-1', data: { amount: 200 }, version: 2, timestamp: new Date() },
    ]);

    expect(account.owner).toBe('Bob');
    expect(account.balance).toBe(200);
    expect(account.version).toBe(2);
    expect(account.uncommittedEvents).toHaveLength(0);
  });
});

describe('InMemoryEventStore', () => {
  it('should append and retrieve events', async () => {
    const store = new InMemoryEventStore();

    await store.append('acc-1', [
      { eventType: 'AccountCreated', aggregateId: 'acc-1', data: { owner: 'Alice' }, version: 1, timestamp: new Date() },
      { eventType: 'MoneyDeposited', aggregateId: 'acc-1', data: { amount: 100 }, version: 2, timestamp: new Date() },
    ], 0);

    const events = await store.getEvents('acc-1');
    expect(events).toHaveLength(2);
    expect(events[0].eventType).toBe('AccountCreated');
    expect(events[0].position).toBe(1);
  });

  it('should detect concurrency conflicts', async () => {
    const store = new InMemoryEventStore();
    await store.append('acc-1', [
      { eventType: 'AccountCreated', aggregateId: 'acc-1', data: {}, version: 1, timestamp: new Date() },
    ], 0);

    await expect(
      store.append('acc-1', [
        { eventType: 'MoneyDeposited', aggregateId: 'acc-1', data: { amount: 50 }, version: 2, timestamp: new Date() },
      ], 0), // Wrong expected version
    ).rejects.toThrow('Concurrency conflict');
  });

  it('should get events from a specific version', async () => {
    const store = new InMemoryEventStore();
    await store.append('acc-1', [
      { eventType: 'E1', aggregateId: 'acc-1', data: {}, version: 1, timestamp: new Date() },
      { eventType: 'E2', aggregateId: 'acc-1', data: {}, version: 2, timestamp: new Date() },
      { eventType: 'E3', aggregateId: 'acc-1', data: {}, version: 3, timestamp: new Date() },
    ], 0);

    const events = await store.getEvents('acc-1', 1);
    expect(events).toHaveLength(2);
    expect(events[0].eventType).toBe('E2');
  });
});

describe('AggregateRepository', () => {
  it('should save and load an aggregate', async () => {
    const store = new InMemoryEventStore();
    const repo = new AggregateRepository(BankAccount, store);

    const account = BankAccount.create('acc-1', 'Alice');
    account.deposit(100);
    await repo.save(account);

    const loaded = await repo.load('acc-1');
    expect(loaded).not.toBeNull();
    expect(loaded!.owner).toBe('Alice');
    expect(loaded!.balance).toBe(100);
    expect(loaded!.version).toBe(2);
  });

  it('should return null for non-existent aggregate', async () => {
    const store = new InMemoryEventStore();
    const repo = new AggregateRepository(BankAccount, store);
    const result = await repo.load('nonexistent');
    expect(result).toBeNull();
  });
});

describe('ProjectionEngine', () => {
  it('should process events through projections', async () => {
    const store = new InMemoryEventStore();
    await store.append('acc-1', [
      { eventType: 'AccountCreated', aggregateId: 'acc-1', data: { owner: 'Alice' }, version: 1, timestamp: new Date() },
      { eventType: 'MoneyDeposited', aggregateId: 'acc-1', data: { amount: 100 }, version: 2, timestamp: new Date() },
    ], 0);

    const events: StoredEvent[] = [];
    const projection: IProjection = {
      name: 'test-projection',
      handle: async (event) => { events.push(event); },
    };

    const engine = new ProjectionEngine(store);
    engine.register(projection);
    await engine.catchUp();

    expect(events).toHaveLength(2);
    expect(events[0].eventType).toBe('AccountCreated');
  });
});
