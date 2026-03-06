import { describe, it, expect } from 'vitest';
import {
  EntityTypeBuilder,
  PropertyBuilder,
  RelationshipBuilder,
  IndexBuilder,
  ModelBuilder,
} from '../index.js';
import type { IEntityTypeConfiguration } from '../index.js';

class User {
  Id!: string;
  Email!: string;
  Name!: string;
  Posts!: any[];
}

class Post {
  Id!: string;
  Title!: string;
  AuthorId!: string;
  Author!: User;
}

describe('PropertyBuilder', () => {
  it('should build property configuration', () => {
    const builder = new PropertyBuilder('email');
    const config = builder
      .hasColumnName('email_address')
      .hasColumnType('varchar')
      .hasMaxLength(255)
      .isRequired()
      .isUnique()
      .getConfig();

    expect(config.name).toBe('email');
    expect(config.columnName).toBe('email_address');
    expect(config.columnType).toBe('varchar');
    expect(config.maxLength).toBe(255);
    expect(config.isRequired).toBe(true);
    expect(config.isUnique).toBe(true);
  });

  it('should support timestamp columns', () => {
    const config = new PropertyBuilder('createdAt').isCreateDate().getConfig();
    expect(config.isCreateDate).toBe(true);
  });
});

describe('RelationshipBuilder', () => {
  it('should build one-to-many relationship', () => {
    const builder = new RelationshipBuilder('one-to-many', 'Posts', Post);
    const config = builder.withOne('Author').onDelete('CASCADE').getConfig();

    expect(config.type).toBe('one-to-many');
    expect(config.propertyName).toBe('Posts');
    expect(config.inverseSide).toBe('Author');
    expect(config.onDelete).toBe('CASCADE');
  });

  it('should build many-to-one with join column', () => {
    const builder = new RelationshipBuilder('many-to-one', 'Author', User);
    const config = builder.withMany('Posts').setJoinColumn('AuthorId').getConfig();

    expect(config.type).toBe('many-to-one');
    expect(config.inverseSide).toBe('Posts');
    expect(config.joinColumn).toBe('AuthorId');
  });
});

describe('IndexBuilder', () => {
  it('should build index configuration', () => {
    const builder = new IndexBuilder(['Email', 'Name']);
    const config = builder.isUnique().hasName('idx_email_name').getConfig();

    expect(config.properties).toEqual(['Email', 'Name']);
    expect(config.unique).toBe(true);
    expect(config.name).toBe('idx_email_name');
  });
});

describe('EntityTypeBuilder', () => {
  it('should build entity configuration', () => {
    const builder = new EntityTypeBuilder<User>(User);
    builder.toTable('users');
    builder.hasKey('Id');
    builder.property('Email').hasColumnType('varchar').hasMaxLength(255).isRequired();
    builder.property('Name').hasColumnType('varchar').hasMaxLength(100);
    builder.hasMany('Posts', Post);
    builder.hasIndex('Email').isUnique();

    const config = builder.getConfig();
    expect(config.tableName).toBe('users');
    expect(config.primaryKeys).toEqual(['Id']);
    expect(config.properties).toHaveLength(2);
    expect(config.relationships).toHaveLength(1);
    expect(config.indexes).toHaveLength(1);
  });
});

describe('ModelBuilder', () => {
  it('should apply entity configurations', () => {
    class UserConfiguration implements IEntityTypeConfiguration<User> {
      objectClass() { return User; }
      configure(builder: EntityTypeBuilder<User>): void {
        builder.toTable('users');
        builder.hasKey('Id');
        builder.property('Email').hasColumnType('varchar').hasMaxLength(255).isRequired();
      }
    }

    const modelBuilder = new ModelBuilder();
    modelBuilder.applyConfiguration(new UserConfiguration());

    expect(modelBuilder.entityCount).toBe(1);
    expect(modelBuilder.getEntityClasses()).toContain(User);

    const configs = modelBuilder.getConfigurations();
    expect(configs).toHaveLength(1);
    expect(configs[0].tableName).toBe('users');
    expect(configs[0].primaryKeys).toEqual(['Id']);
  });

  it('should support inline entity configuration', () => {
    const modelBuilder = new ModelBuilder();
    modelBuilder.entity(Post)
      .toTable('posts')
      .hasKey('Id')
      .property('Title').hasColumnType('varchar').hasMaxLength(200);

    expect(modelBuilder.entityCount).toBe(1);
    const configs = modelBuilder.getConfigurations();
    expect(configs[0].tableName).toBe('posts');
  });

  it('should return same builder for same entity', () => {
    const modelBuilder = new ModelBuilder();
    const b1 = modelBuilder.entity(User);
    const b2 = modelBuilder.entity(User);
    expect(b1).toBe(b2);
    expect(modelBuilder.entityCount).toBe(1);
  });
});

describe('DbSet', () => {
  it('should track add/update/remove operations', async () => {
    const { DbSet } = await import('../db-set.js');
    const mockRepo = {
      findOne: async () => null,
      find: async () => [],
      count: async () => 0,
      query: async () => [],
    };

    const dbSet = new DbSet(mockRepo as any);
    const entity = { Id: '1', Email: 'test@test.com' };

    expect(dbSet.add(entity)).toBe(entity);
    expect(dbSet.update(entity)).toBe(entity);
    expect(dbSet.remove(entity)).toBe(entity);
    expect(dbSet.addRange(entity)).toEqual([entity]);
  });
});
