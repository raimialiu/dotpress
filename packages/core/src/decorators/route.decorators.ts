import 'reflect-metadata';
import { ROUTE_METADATA } from '../constants/symbols.js';
import { HttpMethod } from '../http/http-methods.js';

export interface RouteDefinition {
  method: HttpMethod;
  path: string;
  handlerName: string;
}

function createRouteDecorator(method: HttpMethod) {
  return (path: string = ''): MethodDecorator => {
    return (target: Object, propertyKey: string | symbol, _descriptor: PropertyDescriptor) => {
      const routes: RouteDefinition[] =
        Reflect.getOwnMetadata(ROUTE_METADATA, target.constructor) ?? [];

      routes.push({
        method,
        path,
        handlerName: String(propertyKey),
      });

      Reflect.defineMetadata(ROUTE_METADATA, routes, target.constructor);
    };
  };
}

export const Get = createRouteDecorator(HttpMethod.GET);
export const Post = createRouteDecorator(HttpMethod.POST);
export const Put = createRouteDecorator(HttpMethod.PUT);
export const Delete = createRouteDecorator(HttpMethod.DELETE);
export const Patch = createRouteDecorator(HttpMethod.PATCH);
