import type { EntityTypeBuilder } from '../builders/entity-type.builder.js';

export interface IEntityTypeConfiguration<TEntity> {
  objectClass(): new () => TEntity;
  configure(builder: EntityTypeBuilder<TEntity>): void;
}
