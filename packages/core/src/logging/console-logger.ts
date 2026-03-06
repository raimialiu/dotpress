import { LogLevel, type ILogger } from './logger.interface.js';

export class ConsoleLogger implements ILogger {
  constructor(
    private readonly category: string = 'App',
    private readonly minLevel: LogLevel = LogLevel.Info,
  ) {}

  debug(message: string, ...args: unknown[]): void {
    if (this.minLevel <= LogLevel.Debug) {
      console.debug(`[${this.timestamp()}] [DBG] [${this.category}] ${message}`, ...args);
    }
  }

  info(message: string, ...args: unknown[]): void {
    if (this.minLevel <= LogLevel.Info) {
      console.log(`[${this.timestamp()}] [INF] [${this.category}] ${message}`, ...args);
    }
  }

  warn(message: string, ...args: unknown[]): void {
    if (this.minLevel <= LogLevel.Warn) {
      console.warn(`[${this.timestamp()}] [WRN] [${this.category}] ${message}`, ...args);
    }
  }

  error(message: string, ...args: unknown[]): void {
    if (this.minLevel <= LogLevel.Error) {
      console.error(`[${this.timestamp()}] [ERR] [${this.category}] ${message}`, ...args);
    }
  }

  private timestamp(): string {
    return new Date().toISOString();
  }
}
