// Interfaces
export type { IEntityTypeConfiguration } from './interfaces/entity-type-configuration.interface.js';

// Builders
export { PropertyBuilder, type PropertyConfiguration } from './builders/property.builder.js';
export { RelationshipBuilder, type RelationshipConfiguration } from './builders/relationship.builder.js';
export { IndexBuilder, type IndexConfiguration } from './builders/index.builder.js';
export { EntityTypeBuilder, type EntityConfiguration } from './builders/entity-type.builder.js';
export { ModelBuilder } from './builders/model.builder.js';
export { EntitySchemaFactory } from './builders/entity-schema.factory.js';

// Data access
export { DbSet, DbSetQuery } from './db-set.js';
export { DbContext, DatabaseFacade } from './db-context.js';

// Plugin
export { OrmPlugin, orm, DataSourceToken, DbContextToken, type OrmPluginOptions, type ConfigurationDirOptions } from './plugin/orm.plugin.js';
