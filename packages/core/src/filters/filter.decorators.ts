import 'reflect-metadata';
import { FILTER_METADATA, SKIP_FILTER_METADATA } from '../constants/symbols.js';
import type { IActionFilter, IAsyncActionFilter } from './interfaces/action-filter.interface.js';

export interface FilterMetadata {
  filter: (new (...args: any[]) => IActionFilter | IAsyncActionFilter) | IActionFilter | IAsyncActionFilter;
  order: number;
  args: any[];
}

export const FilterOrder = {
  Authorization: -1000,
  Resource: -500,
  Action: 0,
  Exception: 500,
  Result: 1000,
} as const;

export function UseFilter(
  filter: (new (...args: any[]) => IActionFilter | IAsyncActionFilter) | IActionFilter | IAsyncActionFilter,
  order: number = FilterOrder.Action,
  ...args: any[]
): ClassDecorator & MethodDecorator {
  return (target: any, propertyKey?: string | symbol, _descriptor?: PropertyDescriptor) => {
    const metadataTarget = propertyKey ? target.constructor : target;
    const metadataKey = propertyKey ?? undefined;

    const existing: FilterMetadata[] = metadataKey
      ? (Reflect.getOwnMetadata(FILTER_METADATA, metadataTarget, metadataKey) ?? [])
      : (Reflect.getOwnMetadata(FILTER_METADATA, metadataTarget) ?? []);

    existing.push({ filter, order, args });

    if (metadataKey) {
      Reflect.defineMetadata(FILTER_METADATA, existing, metadataTarget, metadataKey);
    } else {
      Reflect.defineMetadata(FILTER_METADATA, existing, metadataTarget);
    }
  };
}

export function SkipFilter(
  ...filters: Array<new (...args: any[]) => IActionFilter | IAsyncActionFilter>
): MethodDecorator {
  return (target: Object, propertyKey: string | symbol, _descriptor: PropertyDescriptor) => {
    Reflect.defineMetadata(SKIP_FILTER_METADATA, filters, target.constructor, propertyKey);
  };
}

export function createFilterDecorator(
  filterClass: new (...args: any[]) => IActionFilter | IAsyncActionFilter,
  order: number = FilterOrder.Action,
  ...defaultArgs: any[]
) {
  return (...args: any[]): ClassDecorator & MethodDecorator => {
    return UseFilter(filterClass, order, ...defaultArgs, ...args);
  };
}

export function getFilterMetadata(
  controllerClass: new (...args: any[]) => any,
  methodName?: string,
): FilterMetadata[] {
  const classFilters: FilterMetadata[] =
    Reflect.getOwnMetadata(FILTER_METADATA, controllerClass) ?? [];

  if (!methodName) return classFilters;

  const methodFilters: FilterMetadata[] =
    Reflect.getOwnMetadata(FILTER_METADATA, controllerClass, methodName) ?? [];

  const skipped: Array<new (...args: any[]) => any> =
    Reflect.getOwnMetadata(SKIP_FILTER_METADATA, controllerClass, methodName) ?? [];

  const combined = [...classFilters, ...methodFilters].filter((fm) => {
    if (typeof fm.filter === 'function' && skipped.includes(fm.filter as any)) {
      return false;
    }
    return true;
  });

  return combined.sort((a, b) => a.order - b.order);
}
