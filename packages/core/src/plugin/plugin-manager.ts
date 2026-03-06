import type {
  IDotpressPlugin,
  PluginRegistrationContext,
  PluginBuildContext,
  PluginStartContext,
} from './plugin.interface.js';
import type { ILogger } from '../logging/logger.interface.js';

export class PluginManager {
  private plugins: IDotpressPlugin[] = [];
  private registered = new Set<string>();

  constructor(private readonly logger: ILogger) {}

  add(plugin: IDotpressPlugin): void {
    if (this.registered.has(plugin.name)) {
      throw new Error(`Plugin '${plugin.name}' is already registered`);
    }
    this.plugins.push(plugin);
    this.registered.add(plugin.name);
  }

  async register(context: PluginRegistrationContext): Promise<void> {
    const sorted = this.topologicalSort();
    for (const plugin of sorted) {
      this.logger.info(`Registering plugin: ${plugin.name}@${plugin.version}`);
      await plugin.onRegister(context);
    }
  }

  async build(context: PluginBuildContext): Promise<void> {
    const sorted = this.topologicalSort();
    for (const plugin of sorted) {
      if (plugin.onBuild) {
        this.logger.info(`Building plugin: ${plugin.name}`);
        await plugin.onBuild(context);
      }
    }
  }

  async start(context: PluginStartContext): Promise<void> {
    const sorted = this.topologicalSort();
    for (const plugin of sorted) {
      if (plugin.onStart) {
        this.logger.info(`Starting plugin: ${plugin.name}`);
        await plugin.onStart(context);
      }
    }
  }

  async stop(): Promise<void> {
    // Stop in reverse order
    const sorted = this.topologicalSort().reverse();
    for (const plugin of sorted) {
      if (plugin.onStop) {
        this.logger.info(`Stopping plugin: ${plugin.name}`);
        await plugin.onStop();
      }
    }
  }

  private topologicalSort(): IDotpressPlugin[] {
    const visited = new Set<string>();
    const sorted: IDotpressPlugin[] = [];
    const visiting = new Set<string>();
    const byName = new Map<string, IDotpressPlugin>();

    for (const plugin of this.plugins) {
      byName.set(plugin.name, plugin);
    }

    const visit = (plugin: IDotpressPlugin) => {
      if (visited.has(plugin.name)) return;
      if (visiting.has(plugin.name)) {
        throw new Error(`Circular plugin dependency detected: ${plugin.name}`);
      }

      visiting.add(plugin.name);

      for (const dep of plugin.dependencies ?? []) {
        const depPlugin = byName.get(dep);
        if (!depPlugin) {
          throw new Error(`Plugin '${plugin.name}' depends on '${dep}' which is not registered`);
        }
        visit(depPlugin);
      }

      visiting.delete(plugin.name);
      visited.add(plugin.name);
      sorted.push(plugin);
    };

    for (const plugin of this.plugins) {
      visit(plugin);
    }

    return sorted;
  }
}
