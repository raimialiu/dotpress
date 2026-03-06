import 'reflect-metadata';

const AUTHORIZE_KEY = Symbol('dotpress:authorize');
const ALLOW_ANONYMOUS_KEY = Symbol('dotpress:allowAnonymous');
const ROLES_KEY = Symbol('dotpress:roles');
const PERMISSIONS_KEY = Symbol('dotpress:permissions');

export function Authorize(roles?: string | string[]): ClassDecorator & MethodDecorator {
  return (target: any, propertyKey?: string | symbol) => {
    if (propertyKey) {
      Reflect.defineMetadata(AUTHORIZE_KEY, true, target, propertyKey);
      if (roles) {
        const roleArr = Array.isArray(roles) ? roles : [roles];
        Reflect.defineMetadata(ROLES_KEY, roleArr, target, propertyKey);
      }
    } else {
      Reflect.defineMetadata(AUTHORIZE_KEY, true, target);
      if (roles) {
        const roleArr = Array.isArray(roles) ? roles : [roles];
        Reflect.defineMetadata(ROLES_KEY, roleArr, target);
      }
    }
  };
}

export function AllowAnonymous(): MethodDecorator {
  return (target: any, propertyKey: string | symbol) => {
    Reflect.defineMetadata(ALLOW_ANONYMOUS_KEY, true, target, propertyKey);
  };
}

export function RequirePermission(...permissions: string[]): MethodDecorator {
  return (target: any, propertyKey: string | symbol) => {
    Reflect.defineMetadata(PERMISSIONS_KEY, permissions, target, propertyKey);
  };
}

export function getAuthMetadata(target: any, propertyKey?: string | symbol) {
  const isClassAuthorized = Reflect.getMetadata(AUTHORIZE_KEY, target.constructor || target) === true;
  const isMethodAuthorized = propertyKey
    ? Reflect.getMetadata(AUTHORIZE_KEY, target, propertyKey) === true
    : false;
  const isAnonymous = propertyKey
    ? Reflect.getMetadata(ALLOW_ANONYMOUS_KEY, target, propertyKey) === true
    : false;

  const classRoles: string[] = Reflect.getMetadata(ROLES_KEY, target.constructor || target) || [];
  const methodRoles: string[] = propertyKey
    ? Reflect.getMetadata(ROLES_KEY, target, propertyKey) || []
    : [];
  const permissions: string[] = propertyKey
    ? Reflect.getMetadata(PERMISSIONS_KEY, target, propertyKey) || []
    : [];

  return {
    requiresAuth: (isClassAuthorized || isMethodAuthorized) && !isAnonymous,
    roles: [...classRoles, ...methodRoles],
    permissions,
    isAnonymous,
  };
}
