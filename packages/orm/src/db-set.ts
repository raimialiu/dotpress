import type {
  Repository,
  FindOptionsWhere,
  FindManyOptions,
  FindOneOptions,
  ObjectLiteral,
} from 'typeorm';

export class DbSet<TEntity extends ObjectLiteral> {
  constructor(private repository: Repository<TEntity>) {}

  add(entity: TEntity): TEntity {
    return entity;
  }

  addRange(...entities: TEntity[]): TEntity[] {
    return entities;
  }

  update(entity: TEntity): TEntity {
    return entity;
  }

  updateRange(...entities: TEntity[]): TEntity[] {
    return entities;
  }

  remove(entity: TEntity): TEntity {
    return entity;
  }

  removeRange(...entities: TEntity[]): TEntity[] {
    return entities;
  }

  async find(id: any): Promise<TEntity | null> {
    return await this.repository.findOne({
      where: { Id: id } as any,
    } as FindOneOptions<TEntity>);
  }

  async findOne(where: FindOptionsWhere<TEntity>): Promise<TEntity | null> {
    return await this.repository.findOne({ where } as FindOneOptions<TEntity>);
  }

  async findAll(options?: FindManyOptions<TEntity>): Promise<TEntity[]> {
    return await this.repository.find(options);
  }

  async toList(): Promise<TEntity[]> {
    return await this.repository.find();
  }

  async firstOrDefault(where?: FindOptionsWhere<TEntity>): Promise<TEntity | null> {
    if (where) {
      return await this.repository.findOne({ where } as FindOneOptions<TEntity>);
    }
    const results = await this.repository.find({ take: 1 });
    return results[0] || null;
  }

  async single(where: FindOptionsWhere<TEntity>): Promise<TEntity> {
    const results = await this.repository.find({ where, take: 2 } as FindManyOptions<TEntity>);
    if (results.length === 0) throw new Error('Sequence contains no elements');
    if (results.length > 1) throw new Error('Sequence contains more than one element');
    return results[0];
  }

  async singleOrDefault(where?: FindOptionsWhere<TEntity>): Promise<TEntity | null> {
    try {
      return await this.single(where as FindOptionsWhere<TEntity>);
    } catch {
      return null;
    }
  }

  async any(where?: FindOptionsWhere<TEntity>): Promise<boolean> {
    const count = await this.repository.count(
      where ? ({ where } as FindManyOptions<TEntity>) : undefined,
    );
    return count > 0;
  }

  async count(where?: FindOptionsWhere<TEntity>): Promise<number> {
    return await this.repository.count(
      where ? ({ where } as FindManyOptions<TEntity>) : undefined,
    );
  }

  where(where: FindOptionsWhere<TEntity>): DbSetQuery<TEntity> {
    return new DbSetQuery(this.repository, where);
  }

  include(...relations: string[]): DbSetQuery<TEntity> {
    return new DbSetQuery(this.repository, undefined, relations);
  }

  orderBy(property: keyof TEntity, direction: 'ASC' | 'DESC' = 'ASC'): DbSetQuery<TEntity> {
    return new DbSetQuery(this.repository, undefined, [], { [property]: direction });
  }

  take(count: number): DbSetQuery<TEntity> {
    return new DbSetQuery(this.repository, undefined, [], {}, count);
  }

  skip(count: number): DbSetQuery<TEntity> {
    return new DbSetQuery(this.repository, undefined, [], {}, undefined, count);
  }

  async fromSql(sql: string, parameters?: any[]): Promise<TEntity[]> {
    return await this.repository.query(sql, parameters);
  }

  getRepository(): Repository<TEntity> {
    return this.repository;
  }
}

export class DbSetQuery<TEntity extends ObjectLiteral> {
  private options: FindManyOptions<TEntity> = {};

  constructor(
    private repository: Repository<TEntity>,
    where?: FindOptionsWhere<TEntity>,
    relations?: string[],
    order?: Record<string, 'ASC' | 'DESC'>,
    take?: number,
    skip?: number,
  ) {
    if (where) this.options.where = where;
    if (relations?.length) this.options.relations = relations;
    if (order) this.options.order = order as any;
    if (take) this.options.take = take;
    if (skip) this.options.skip = skip;
  }

  where(where: FindOptionsWhere<TEntity>): this {
    this.options.where = where;
    return this;
  }

  include(...relations: string[]): this {
    this.options.relations = [...relations];
    return this;
  }

  orderBy(property: keyof TEntity, direction: 'ASC' | 'DESC' = 'ASC'): this {
    this.options.order = { ...this.options.order, [property]: direction } as any;
    return this;
  }

  thenBy(property: keyof TEntity, direction: 'ASC' | 'DESC' = 'ASC'): this {
    return this.orderBy(property, direction);
  }

  take(count: number): this {
    this.options.take = count;
    return this;
  }

  skip(count: number): this {
    this.options.skip = count;
    return this;
  }

  async toList(): Promise<TEntity[]> {
    return await this.repository.find(this.options);
  }

  async firstOrDefault(): Promise<TEntity | null> {
    const results = await this.repository.find({ ...this.options, take: 1 });
    return results[0] || null;
  }

  async single(): Promise<TEntity> {
    const results = await this.repository.find({ ...this.options, take: 2 });
    if (results.length === 0) throw new Error('Sequence contains no elements');
    if (results.length > 1) throw new Error('Sequence contains more than one element');
    return results[0];
  }

  async count(): Promise<number> {
    return await this.repository.count(this.options);
  }

  async any(): Promise<boolean> {
    return (await this.count()) > 0;
  }
}
