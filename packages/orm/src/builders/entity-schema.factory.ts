import {
  EntitySchema,
  type EntitySchemaColumnOptions,
  type EntitySchemaRelationOptions,
  type EntitySchemaOptions,
} from 'typeorm';
import type { EntityConfiguration } from './entity-type.builder.js';
import type { PropertyConfiguration } from './property.builder.js';

export class EntitySchemaFactory {
  static createSchema<T>(config: EntityConfiguration): EntitySchema<T> {
    const columns: Record<string, EntitySchemaColumnOptions> = {};
    const relations: Record<string, EntitySchemaRelationOptions> = {};

    // Build property lookup maps
    const propertyToColumnMap = new Map<string, string>();
    const propertyConfigMap = new Map<string, PropertyConfiguration>();
    for (const prop of config.properties) {
      const columnName = prop.columnName || prop.name;
      propertyToColumnMap.set(prop.name, columnName);
      propertyConfigMap.set(prop.name, prop);
    }

    // Collect FK property names referenced by relationships (relations handle them)
    const fkPropertyNames = new Set<string>();
    for (const rel of config.relationships) {
      if (rel.joinColumn) {
        fkPropertyNames.add(rel.joinColumn);
      }
    }

    // Build columns (excluding FK columns handled by relations)
    for (const prop of config.properties) {
      if (!fkPropertyNames.has(prop.name)) {
        columns[prop.name] = this.buildColumnOptions(prop);
      }
    }

    // Mark primary keys
    for (const pk of config.primaryKeys) {
      if (columns[pk]) {
        columns[pk].primary = true;
      } else if (!fkPropertyNames.has(pk)) {
        columns[pk] = { type: 'varchar', primary: true };
      }
    }

    // Build relationships
    for (const rel of config.relationships) {
      relations[rel.propertyName] = this.buildRelationOptions(rel, propertyToColumnMap, propertyConfigMap);
    }

    const schemaOptions: EntitySchemaOptions<T> = {
      name: config.entityClass.name,
      tableName: config.tableName || config.entityClass.name.toLowerCase(),
      target: config.entityClass as any,
      columns: columns as any,
      relations: relations as any,
    };

    if (config.indexes.length > 0) {
      schemaOptions.indices = config.indexes.map((idx) => ({
        name: idx.name,
        columns: idx.properties,
        unique: idx.unique,
      }));
    }

    return new EntitySchema<T>(schemaOptions);
  }

  private static buildColumnOptions(prop: PropertyConfiguration): EntitySchemaColumnOptions {
    const options: EntitySchemaColumnOptions = {
      type: (prop.columnType as any) || 'varchar',
    };

    if (prop.columnName) options.name = prop.columnName;
    if (prop.length !== undefined) options.length = prop.length;
    if (prop.maxLength !== undefined) options.length = prop.maxLength;
    if (prop.isRequired !== undefined) options.nullable = !prop.isRequired;
    else options.nullable = true;
    if (prop.default !== undefined) options.default = prop.default;
    if (prop.isUnique) options.unique = true;
    if (prop.precision !== undefined) options.precision = prop.precision;
    if (prop.scale !== undefined) options.scale = prop.scale;
    if (prop.isPrimaryKey) options.primary = true;
    if (prop.isGenerated) options.generated = 'uuid';
    if (prop.isCreateDate) options.createDate = true;
    if (prop.isUpdateDate) options.updateDate = true;

    return options;
  }

  private static buildRelationOptions(
    rel: { type: string; propertyName: string; relatedEntity: new (...args: any[]) => any; inverseSide?: string; onDelete?: string; onUpdate?: string; cascade?: boolean | string[]; eager?: boolean; joinColumn?: string },
    propertyToColumnMap: Map<string, string>,
    propertyConfigMap: Map<string, PropertyConfiguration>,
  ): EntitySchemaRelationOptions {
    const options: EntitySchemaRelationOptions = {
      type: rel.type as any,
      target: rel.relatedEntity.name,
    };

    if (rel.inverseSide) options.inverseSide = rel.inverseSide;

    if (rel.joinColumn) {
      const columnName = propertyToColumnMap.get(rel.joinColumn) || rel.joinColumn;
      const fkProp = propertyConfigMap.get(rel.joinColumn);

      const joinColumnConfig: any = { name: columnName, referencedColumnName: 'Id' };
      if (fkProp?.columnType) joinColumnConfig.type = fkProp.columnType;
      if (fkProp?.length !== undefined) joinColumnConfig.length = fkProp.length;
      if (fkProp?.isRequired !== undefined) options.nullable = !fkProp.isRequired;

      options.joinColumn = joinColumnConfig;
    }

    if (rel.onDelete) options.onDelete = rel.onDelete;
    if (rel.onUpdate) options.onUpdate = rel.onUpdate;
    if (rel.cascade !== undefined) options.cascade = rel.cascade;
    if (rel.eager !== undefined) options.eager = rel.eager;

    return options;
  }
}
