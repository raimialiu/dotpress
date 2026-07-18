import type { EntitySchemaRelationOptions } from 'typeorm';

export interface RelationshipConfiguration {
  type: 'one-to-many' | 'many-to-one' | 'one-to-one' | 'many-to-many';
  propertyName: string;
  relatedEntity: new (...args: any[]) => any;
  inverseSide?: string;
  onDelete?: EntitySchemaRelationOptions['onDelete'];
  onUpdate?: EntitySchemaRelationOptions['onUpdate'];
  cascade?: EntitySchemaRelationOptions['cascade'];
  eager?: boolean;
  joinColumn?: string;
}

export class RelationshipBuilder {
  private config: RelationshipConfiguration;

  constructor(type: RelationshipConfiguration['type'], propertyName: string, relatedEntity: new (...args: any[]) => any) {
    this.config = { type, propertyName, relatedEntity };
  }

  withOne(inverseSide: string): this { this.config.inverseSide = inverseSide; this.config.type = this.config.type === 'one-to-many' ? 'one-to-many' : 'many-to-one'; return this; }
  withMany(inverseSide: string): this { this.config.inverseSide = inverseSide; return this; }
  onDelete(action: RelationshipConfiguration['onDelete']): this { this.config.onDelete = action; return this; }
  onUpdate(action: RelationshipConfiguration['onUpdate']): this { this.config.onUpdate = action; return this; }
  cascade(cascade: EntitySchemaRelationOptions['cascade']): this { this.config.cascade = cascade; return this; }
  isEager(): this { this.config.eager = true; return this; }
  setJoinColumn(propertyName: string): this { this.config.joinColumn = propertyName; return this; }

  getConfig(): RelationshipConfiguration { return { ...this.config }; }
}
