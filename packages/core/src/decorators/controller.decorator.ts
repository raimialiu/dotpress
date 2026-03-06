import 'reflect-metadata';
import { CONTROLLER_METADATA, INJECTABLE_METADATA } from '../constants/symbols.js';
import { ControllerRegistry } from '../mvc/controller-registry.js';

export interface ControllerOptions {
  path: string;
  tag?: string;
}

export interface ControllerMetadata {
  path: string;
  tag?: string;
}

export function Controller(pathOrOptions: string | ControllerOptions): ClassDecorator {
  return (target: Function) => {
    const metadata: ControllerMetadata =
      typeof pathOrOptions === 'string'
        ? { path: pathOrOptions }
        : { path: pathOrOptions.path, tag: pathOrOptions.tag };

    Reflect.defineMetadata(CONTROLLER_METADATA, metadata, target);
    Reflect.defineMetadata(INJECTABLE_METADATA, true, target);
    ControllerRegistry.register(target as new (...args: any[]) => any);
  };
}
