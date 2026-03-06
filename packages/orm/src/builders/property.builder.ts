export interface PropertyConfiguration {
  name: string;
  columnName?: string;
  columnType?: string;
  length?: number;
  maxLength?: number;
  isRequired?: boolean;
  isUnique?: boolean;
  default?: any;
  precision?: number;
  scale?: number;
  isGenerated?: boolean;
  isPrimaryKey?: boolean;
  isCreateDate?: boolean;
  isUpdateDate?: boolean;
}

export class PropertyBuilder {
  private config: PropertyConfiguration;

  constructor(name: string) {
    this.config = { name };
  }

  hasColumnName(name: string): this { this.config.columnName = name; return this; }
  hasColumnType(type: string): this { this.config.columnType = type; return this; }
  hasLength(length: number): this { this.config.length = length; return this; }
  hasMaxLength(maxLength: number): this { this.config.maxLength = maxLength; return this; }
  isRequired(): this { this.config.isRequired = true; return this; }
  isOptional(): this { this.config.isRequired = false; return this; }
  isUnique(): this { this.config.isUnique = true; return this; }
  hasDefault(value: any): this { this.config.default = value; return this; }
  hasPrecision(precision: number): this { this.config.precision = precision; return this; }
  hasScale(scale: number): this { this.config.scale = scale; return this; }
  isGenerated(): this { this.config.isGenerated = true; return this; }
  isPrimaryKey(): this { this.config.isPrimaryKey = true; return this; }
  isCreateDate(): this { this.config.isCreateDate = true; return this; }
  isUpdateDate(): this { this.config.isUpdateDate = true; return this; }

  getConfig(): PropertyConfiguration { return { ...this.config }; }
}
