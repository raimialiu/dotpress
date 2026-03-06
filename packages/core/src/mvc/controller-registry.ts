import 'reflect-metadata';
import { CONTROLLER_METADATA } from '../constants/symbols.js';
import type { ControllerMetadata } from '../decorators/controller.decorator.js';

export class ControllerRegistry {
  private static controllers: Array<new (...args: any[]) => any> = [];

  static register(controller: new (...args: any[]) => any): void {
    if (!this.controllers.includes(controller)) {
      this.controllers.push(controller);
    }
  }

  static getAll(): Array<new (...args: any[]) => any> {
    return [...this.controllers];
  }

  static getMetadata(controller: new (...args: any[]) => any): ControllerMetadata | undefined {
    return Reflect.getOwnMetadata(CONTROLLER_METADATA, controller);
  }

  static clear(): void {
    this.controllers = [];
  }
}
