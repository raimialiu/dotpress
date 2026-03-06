import type {
  DataSource,
  EntityTarget,
  ObjectLiteral,
  QueryRunner,
  Repository,
} from 'typeorm';
import { DbSet } from './db-set.js';
import { ModelBuilder } from './builders/model.builder.js';

export abstract class DbContext {
  private dataSource: DataSource;
  private queryRunner?: QueryRunner;
  private isInTransaction = false;
  private entitiesToAdd: Map<string, any[]> = new Map();
  private entitiesToUpdate: Map<string, any[]> = new Map();
  private entitiesToRemove: Map<string, any[]> = new Map();

  constructor(dataSource: DataSource) {
    this.dataSource = dataSource;
  }

  protected abstract onModelCreating(modelBuilder: ModelBuilder): void;

  protected set<TEntity extends ObjectLiteral>(entity: EntityTarget<TEntity>): DbSet<TEntity> {
    const repository = this.dataSource.getRepository(entity);
    const dbSet = new DbSet<TEntity>(repository);

    const originalAdd = dbSet.add.bind(dbSet);
    dbSet.add = (e: TEntity) => {
      this.trackForAdd(entity, e);
      return originalAdd(e);
    };

    const originalAddRange = dbSet.addRange.bind(dbSet);
    dbSet.addRange = (...entities: TEntity[]) => {
      entities.forEach((e) => this.trackForAdd(entity, e));
      return originalAddRange(...entities);
    };

    const originalUpdate = dbSet.update.bind(dbSet);
    dbSet.update = (e: TEntity) => {
      this.trackForUpdate(entity, e);
      return originalUpdate(e);
    };

    const originalUpdateRange = dbSet.updateRange.bind(dbSet);
    dbSet.updateRange = (...entities: TEntity[]) => {
      entities.forEach((e) => this.trackForUpdate(entity, e));
      return originalUpdateRange(...entities);
    };

    const originalRemove = dbSet.remove.bind(dbSet);
    dbSet.remove = (e: TEntity) => {
      this.trackForRemoval(entity, e);
      return originalRemove(e);
    };

    const originalRemoveRange = dbSet.removeRange.bind(dbSet);
    dbSet.removeRange = (...entities: TEntity[]) => {
      entities.forEach((e) => this.trackForRemoval(entity, e));
      return originalRemoveRange(...entities);
    };

    return dbSet;
  }

  protected getRepository<TEntity extends ObjectLiteral>(entity: EntityTarget<TEntity>): Repository<TEntity> {
    return this.dataSource.getRepository(entity);
  }

  async saveChanges(): Promise<number> {
    let affectedRows = 0;

    try {
      if (!this.isInTransaction) {
        this.queryRunner = this.dataSource.createQueryRunner();
        await this.queryRunner.connect();
        await this.queryRunner.startTransaction();
        this.isInTransaction = true;
      }

      for (const [, entities] of this.entitiesToAdd.entries()) {
        for (const entity of entities) {
          const repository = this.queryRunner!.manager.getRepository((entity as any).constructor);
          await repository.save(entity);
          affectedRows++;
        }
      }

      for (const [, entities] of this.entitiesToUpdate.entries()) {
        for (const entity of entities) {
          const repository = this.queryRunner!.manager.getRepository((entity as any).constructor);
          await repository.save(entity);
          affectedRows++;
        }
      }

      for (const [, entities] of this.entitiesToRemove.entries()) {
        for (const entity of entities) {
          const repository = this.queryRunner!.manager.getRepository((entity as any).constructor);
          await repository.remove(entity);
          affectedRows++;
        }
      }

      await this.queryRunner!.commitTransaction();
      this.clearTrackedEntities();
      return affectedRows;
    } catch (error) {
      if (this.queryRunner) {
        await this.queryRunner.rollbackTransaction();
      }
      throw error;
    } finally {
      if (this.queryRunner) {
        await this.queryRunner.release();
        this.queryRunner = undefined;
        this.isInTransaction = false;
      }
    }
  }

  async beginTransaction(): Promise<void> {
    if (this.isInTransaction) throw new Error('Transaction already started');
    this.queryRunner = this.dataSource.createQueryRunner();
    await this.queryRunner.connect();
    await this.queryRunner.startTransaction();
    this.isInTransaction = true;
  }

  async commitTransaction(): Promise<void> {
    if (!this.isInTransaction || !this.queryRunner) throw new Error('No active transaction to commit');
    await this.queryRunner.commitTransaction();
    await this.queryRunner.release();
    this.queryRunner = undefined;
    this.isInTransaction = false;
    this.clearTrackedEntities();
  }

  async rollbackTransaction(): Promise<void> {
    if (!this.isInTransaction || !this.queryRunner) throw new Error('No active transaction to rollback');
    await this.queryRunner.rollbackTransaction();
    await this.queryRunner.release();
    this.queryRunner = undefined;
    this.isInTransaction = false;
    this.clearTrackedEntities();
  }

  get database(): DatabaseFacade {
    return new DatabaseFacade(this.dataSource);
  }

  getDataSource(): DataSource {
    return this.dataSource;
  }

  getModelBuilder(): ModelBuilder {
    const builder = new ModelBuilder();
    this.onModelCreating(builder);
    return builder;
  }

  async dispose(): Promise<void> {
    if (this.queryRunner) {
      await this.queryRunner.release();
    }
    this.clearTrackedEntities();
  }

  private trackForAdd(entityName: string | EntityTarget<any>, entity: any): void {
    const name = typeof entityName === 'string' ? entityName : (entityName as any).name;
    const entities = this.entitiesToAdd.get(name) || [];
    entities.push(entity);
    this.entitiesToAdd.set(name, entities);
  }

  private trackForUpdate(entityName: string | EntityTarget<any>, entity: any): void {
    const name = typeof entityName === 'string' ? entityName : (entityName as any).name;
    const entities = this.entitiesToUpdate.get(name) || [];
    entities.push(entity);
    this.entitiesToUpdate.set(name, entities);
  }

  private trackForRemoval(entityName: string | EntityTarget<any>, entity: any): void {
    const name = typeof entityName === 'string' ? entityName : (entityName as any).name;
    const entities = this.entitiesToRemove.get(name) || [];
    entities.push(entity);
    this.entitiesToRemove.set(name, entities);
  }

  private clearTrackedEntities(): void {
    this.entitiesToAdd.clear();
    this.entitiesToUpdate.clear();
    this.entitiesToRemove.clear();
  }
}

export class DatabaseFacade {
  constructor(private dataSource: DataSource) {}

  async ensureCreated(): Promise<boolean> {
    try {
      await this.dataSource.synchronize();
      return true;
    } catch {
      return false;
    }
  }

  async ensureDeleted(): Promise<boolean> {
    try {
      await this.dataSource.dropDatabase();
      return true;
    } catch {
      return false;
    }
  }

  async canConnect(): Promise<boolean> {
    try {
      return this.dataSource.isInitialized;
    } catch {
      return false;
    }
  }

  async executeSqlRaw(sql: string, parameters?: any[]): Promise<any> {
    return await this.dataSource.query(sql, parameters);
  }

  async migrate(): Promise<void> {
    await this.dataSource.runMigrations();
  }
}
