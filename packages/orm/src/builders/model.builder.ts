import type { IEntityTypeConfiguration } from '../interfaces/entity-type-configuration.interface.js';
import { EntityTypeBuilder, type EntityConfiguration } from './entity-type.builder.js';

export class ModelBuilder {
  private entityBuilders: Map<new (...args: any[]) => any, EntityTypeBuilder<any>> = new Map();

  applyConfiguration<T>(config: IEntityTypeConfiguration<T>): this {
    const entityClass = config.objectClass();
    const builder = new EntityTypeBuilder<T>(entityClass);
    config.configure(builder);
    this.entityBuilders.set(entityClass, builder);
    return this;
  }

  entity<T>(entityClass: new (...args: any[]) => T): EntityTypeBuilder<T> {
    let builder = this.entityBuilders.get(entityClass);
    if (!builder) {
      builder = new EntityTypeBuilder<T>(entityClass);
      this.entityBuilders.set(entityClass, builder);
    }
    return builder;
  }

  getConfigurations(): EntityConfiguration[] {
    return Array.from(this.entityBuilders.values()).map((b) => b.getConfig());
  }

  getEntityClasses(): (new (...args: any[]) => any)[] {
    return Array.from(this.entityBuilders.keys());
  }

  get entityCount(): number {
    return this.entityBuilders.size;
  }
}
