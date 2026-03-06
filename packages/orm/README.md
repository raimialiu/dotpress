# @dotpress/orm

Entity Framework Core-style ORM plugin for Dotpress, built on TypeORM. Provides DbContext, DbSet, fluent entity configuration, and migration support.

## Installation

```bash
npm install @dotpress/orm @dotpress/core typeorm
```

## Usage

```typescript
import { orm } from '@dotpress/orm';

builder.use(orm({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  database: 'myapp',
  entities: ['src/entities/*.ts'],
  migrations: ['src/migrations/*.ts'],
}));
```

### Entities

```typescript
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity()
class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column({ unique: true })
  email!: string;
}
```

### DbContext

```typescript
import { DbContext, DbSet } from '@dotpress/orm';

class AppDbContext extends DbContext {
  users = new DbSet(User);
  orders = new DbSet(Order);
}

// In a handler:
const user = await dbContext.users.findOne({ where: { id } });
await dbContext.users.save({ name: 'Alice', email: 'alice@example.com' });
```

## Peer Dependencies

- `typeorm` ^0.3.0

## License

MIT
