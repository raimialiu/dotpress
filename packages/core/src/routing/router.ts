import type { RouteMetadata } from './route-metadata.interface.js';

interface TrieNode {
  children: Map<string, TrieNode>;
  paramName?: string;
  paramChild?: TrieNode;
  wildcardChild?: TrieNode;
  handlers: Map<string, RouteMetadata>;
}

export interface RouteMatch {
  route: RouteMetadata;
  params: Record<string, string>;
}

function createNode(): TrieNode {
  return {
    children: new Map(),
    handlers: new Map(),
  };
}

export class Router {
  private root: TrieNode = createNode();

  add(route: RouteMetadata): void {
    const segments = this.normalize(route.path);
    let node = this.root;

    for (const segment of segments) {
      if (segment.startsWith(':')) {
        if (!node.paramChild) {
          node.paramChild = createNode();
          node.paramChild.paramName = segment.slice(1);
        }
        node = node.paramChild;
      } else if (segment === '*') {
        if (!node.wildcardChild) {
          node.wildcardChild = createNode();
        }
        node = node.wildcardChild;
      } else {
        if (!node.children.has(segment)) {
          node.children.set(segment, createNode());
        }
        node = node.children.get(segment)!;
      }
    }

    const method = route.method.toUpperCase();
    if (node.handlers.has(method)) {
      throw new Error(`Duplicate route: ${method} ${route.path}`);
    }
    node.handlers.set(method, route);
  }

  match(method: string, path: string): RouteMatch | undefined {
    const segments = this.normalize(path);
    const params: Record<string, string> = {};
    const node = this.search(this.root, segments, 0, params);

    if (!node) return undefined;

    const upperMethod = method.toUpperCase();
    const route = node.handlers.get(upperMethod);
    if (!route) return undefined;

    return { route, params };
  }

  private search(
    node: TrieNode,
    segments: string[],
    index: number,
    params: Record<string, string>,
  ): TrieNode | undefined {
    if (index === segments.length) {
      return node.handlers.size > 0 ? node : undefined;
    }

    const segment = segments[index];

    // 1. Exact match (highest priority)
    const exact = node.children.get(segment);
    if (exact) {
      const result = this.search(exact, segments, index + 1, params);
      if (result) return result;
    }

    // 2. Parameter match
    if (node.paramChild) {
      const savedParam = params[node.paramChild.paramName!];
      params[node.paramChild.paramName!] = segment;
      const result = this.search(node.paramChild, segments, index + 1, params);
      if (result) return result;
      // Restore on backtrack
      if (savedParam !== undefined) {
        params[node.paramChild.paramName!] = savedParam;
      } else {
        delete params[node.paramChild.paramName!];
      }
    }

    // 3. Wildcard match (lowest priority, consumes rest)
    if (node.wildcardChild) {
      params['*'] = segments.slice(index).join('/');
      return node.wildcardChild.handlers.size > 0 ? node.wildcardChild : undefined;
    }

    return undefined;
  }

  private normalize(path: string): string[] {
    return path.split('/').filter(Boolean);
  }
}
