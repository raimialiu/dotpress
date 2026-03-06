import type { RouteMetadata } from './route-metadata.interface.js';
import { Router, type RouteMatch } from './router.js';

export class RouteTable {
  private router = new Router();
  private routes: RouteMetadata[] = [];

  add(route: RouteMetadata): void {
    this.router.add(route);
    this.routes.push(route);
  }

  match(method: string, path: string): RouteMatch | undefined {
    return this.router.match(method, path);
  }

  getAll(): ReadonlyArray<RouteMetadata> {
    return this.routes;
  }
}
