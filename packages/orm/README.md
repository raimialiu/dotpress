# @dotpress/orm

Entity Framework Core-style ORM plugin for Dotpress, built on TypeORM. Provides DbContext, DbSet, fluent entity configuration, and database access helpers.

## Installation

```bash
npm install @dotpress/orm @dotpress/core typeorm pg
```

## Usage

```typescript
import { orm } from '@dotpress/orm';

builder.use(orm({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  database: 'myapp',
  entities: [User],
  dbContext: AppDbContext,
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
import type { DataSource } from 'typeorm';
import { DbContext, DbSet, ModelBuilder } from '@dotpress/orm';

class AppDbContext extends DbContext {
  readonly users: DbSet<User>;

  constructor(dataSource: DataSource) {
    super(dataSource);
    this.users = this.set(User);
  }

  protected onModelCreating(_modelBuilder: ModelBuilder): void {}
}

// In a handler:
const user = await dbContext.users.findOne({ id });
dbContext.users.add(Object.assign(new User(), {
  name: 'Alice',
  email: 'alice@example.com',
}));
await dbContext.saveChanges();
```

## Peer Dependencies

- `typeorm` ^0.3.0

## License

MIT
