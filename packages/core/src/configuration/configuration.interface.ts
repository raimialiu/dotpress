export interface IConfiguration {
  get<T = string>(key: string): T;
  getOrDefault<T>(key: string, defaultValue: T): T;
  getSection(key: string): IConfiguration;
  has(key: string): boolean;
}
