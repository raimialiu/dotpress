import { describe, it, expect } from 'vitest';
import { Configuration } from '../configuration/configuration-loader.js';
import { ConfigurationBuilder } from '../configuration/configuration-builder.js';

describe('Configuration', () => {
  it('should get flat values', () => {
    const config = new Configuration({ host: 'localhost', port: 3000 });
    expect(config.get('host')).toBe('localhost');
    expect(config.get<number>('port')).toBe(3000);
  });

  it('should get nested values with dot notation', () => {
    const config = new Configuration({
      database: { host: 'localhost', port: 5432 },
    });
    expect(config.get('database.host')).toBe('localhost');
    expect(config.get<number>('database.port')).toBe(5432);
  });

  it('should return default for missing keys', () => {
    const config = new Configuration({});
    expect(config.getOrDefault('missing', 'fallback')).toBe('fallback');
  });

  it('should throw for missing required keys', () => {
    const config = new Configuration({});
    expect(() => config.get('missing')).toThrow('not found');
  });

  it('should check has()', () => {
    const config = new Configuration({ a: 1 });
    expect(config.has('a')).toBe(true);
    expect(config.has('b')).toBe(false);
  });

  it('should get section', () => {
    const config = new Configuration({
      database: { host: 'localhost', port: 5432 },
    });
    const section = config.getSection('database');
    expect(section.get('host')).toBe('localhost');
  });
});

describe('ConfigurationBuilder', () => {
  it('should build from in-memory values', () => {
    const builder = new ConfigurationBuilder();
    builder.addInMemory({ app: { name: 'test' } });
    const config = builder.build();
    expect(config.get('app.name')).toBe('test');
  });

  it('should merge multiple sources', () => {
    const builder = new ConfigurationBuilder();
    builder.addInMemory({ a: 1, b: { c: 2 } });
    builder.addInMemory({ b: { d: 3 }, e: 4 });
    const config = builder.build();
    expect(config.get<number>('a')).toBe(1);
    expect(config.get<number>('b.c')).toBe(2);
    expect(config.get<number>('b.d')).toBe(3);
    expect(config.get<number>('e')).toBe(4);
  });

  it('should substitute environment variables', () => {
    process.env.TEST_VAR = 'hello';
    const builder = new ConfigurationBuilder();
    builder.addInMemory({ greeting: '${TEST_VAR} world' });
    const config = builder.build();
    expect(config.get('greeting')).toBe('hello world');
    delete process.env.TEST_VAR;
  });
});
