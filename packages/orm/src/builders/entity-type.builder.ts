import { PropertyBuilder, type PropertyConfiguration } from './property.builder.js';
import { RelationshipBuilder, type RelationshipConfiguration } from './relationship.builder.js';
import { IndexBuilder, type IndexConfiguration } from './index.builder.js';

export interface EntityConfiguration {
  entityClass: new (...args: any[]) => any;
  tableName?: string;
  primaryKeys: string[];
  properties: PropertyConfiguration[];
  relationships: RelationshipConfiguration[];
  indexes: IndexConfiguration[];
}

export class EntityTypeBuilder<TEntity> {
  private config: EntityConfiguration;

  constructor(entityClass: new (...args: any[]) => any) {
    this.config = {
      entityClass,
      primaryKeys: [],
      properties: [],
      relationships: [],
      indexes: [],
    };
  }

  toTable(name: string): this {
    this.config.tableName = name;
    return this;
  }

  hasKey(keyOrKeys: string | string[]): this {
    this.config.primaryKeys = Array.isArray(keyOrKeys) ? keyOrKeys : [keyOrKeys];
    return this;
  }

  property(name: string): PropertyBuilder {
    const builder = new PropertyBuilder(name);
    // Store reference to get config later
    (this.config as any).__pendingProperty = builder;
    this.config.properties.push(builder.getConfig());
    return builder;
  }

  hasIndex(properties: string | string[]): IndexBuilder {
    const builder = new IndexBuilder(properties);
    this.config.indexes.push(builder.getConfig());
    return builder;
  }

  hasMany<TRelated>(propertyName: string, relatedEntity: new (...args: any[]) => TRelated): RelationshipBuilder {
    const builder = new RelationshipBuilder('one-to-many', propertyName, relatedEntity);
    this.config.relationships.push(builder.getConfig());
    return builder;
  }

  hasOne<TRelated>(propertyName: string, relatedEntity: new (...args: any[]) => TRelated): RelationshipBuilder {
    const builder = new RelationshipBuilder('many-to-one', propertyName, relatedEntity);
    this.config.relationships.push(builder.getConfig());
    return builder;
  }

  hasOneToOne<TRelated>(propertyName: string, relatedEntity: new (...args: any[]) => TRelated): RelationshipBuilder {
    const builder = new RelationshipBuilder('one-to-one', propertyName, relatedEntity);
    this.config.relationships.push(builder.getConfig());
    return builder;
  }

  hasManyToMany<TRelated>(propertyName: string, relatedEntity: new (...args: any[]) => TRelated): RelationshipBuilder {
    const builder = new RelationshipBuilder('many-to-many', propertyName, relatedEntity);
    this.config.relationships.push(builder.getConfig());
    return builder;
  }

  getConfig(): EntityConfiguration {
    return this.config;
  }
}
