# @dotpress/event-sourcing

Event sourcing plugin for Dotpress. Build event-driven systems with aggregate roots, event stores, projections, and snapshots.

## Installation

```bash
npm install @dotpress/event-sourcing @dotpress/core
```

## Usage

```typescript
import { eventSourcing, AggregateRoot } from '@dotpress/event-sourcing';

builder.use(eventSourcing());

// Define an aggregate
class BankAccount extends AggregateRoot {
  private balance = 0;

  deposit(amount: number) {
    this.apply(new MoneyDeposited(this.id, amount));
  }

  onMoneyDeposited(event: MoneyDeposited) {
    this.balance += event.amount;
  }
}

// Define a projection
class AccountBalanceProjection {
  async handle(event: MoneyDeposited) {
    await db.query('UPDATE balances SET amount = amount + $1 WHERE id = $2',
      [event.amount, event.aggregateId]);
  }
}
```

### Event Store

Events are persisted to an event store and can be replayed to rebuild state:

```typescript
const account = await eventStore.load(BankAccount, accountId);
account.deposit(100);
await eventStore.save(account);
```

## License

MIT
