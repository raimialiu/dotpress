# @dotpress/event-sourcing

Event sourcing plugin for Dotpress. Build event-driven systems with aggregate roots, event stores, projections, and snapshots.

## Installation

```bash
npm install @dotpress/event-sourcing @dotpress/core
```

## Usage

```typescript
import {
  eventSourcing,
  AggregateRoot,
  AggregateRepository,
  InMemoryEventStore,
  type StoredEvent,
} from '@dotpress/event-sourcing';

builder.use(eventSourcing());

// Define an aggregate
class BankAccount extends AggregateRoot {
  private balance = 0;

  constructor(id?: string) {
    super();
    if (id) this.id = id;
  }

  deposit(amount: number) {
    this.apply('MoneyDeposited', { amount });
  }

  private onMoneyDeposited(data: { amount: number }) {
    this.balance += data.amount;
  }
}

// Define a projection
class AccountBalanceProjection {
  readonly name = 'account-balances';

  async handle(event: StoredEvent) {
    if (event.eventType === 'MoneyDeposited') {
      await updateBalance(event.aggregateId, event.data.amount);
    }
  }
}
```

### Event Store

Events are persisted to an event store and can be replayed to rebuild state:

```typescript
const eventStore = new InMemoryEventStore();
const repository = new AggregateRepository(BankAccount, eventStore);

const account = (await repository.load(accountId)) ?? new BankAccount(accountId);
account.deposit(100);
await repository.save(account);
```

## License

MIT
