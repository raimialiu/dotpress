export interface IndexConfiguration {
  properties: string[];
  unique?: boolean;
  name?: string;
}

export class IndexBuilder {
  private config: IndexConfiguration;

  constructor(properties: string | string[]) {
    this.config = { properties: Array.isArray(properties) ? properties : [properties] };
  }

  isUnique(): this { this.config.unique = true; return this; }
  hasName(name: string): this { this.config.name = name; return this; }

  getConfig(): IndexConfiguration { return { ...this.config }; }
}
