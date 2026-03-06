import 'reflect-metadata';

const WS_GATEWAY_KEY = Symbol('dotpress:wsGateway');
const WS_MESSAGE_KEY = Symbol('dotpress:wsMessage');

export interface GatewayMetadata {
  namespace?: string;
  path?: string;
}

export interface MessageHandlerMetadata {
  event: string;
  methodName: string;
}

export function WebSocketGateway(options?: GatewayMetadata): ClassDecorator {
  return (target: any) => {
    Reflect.defineMetadata(WS_GATEWAY_KEY, options || {}, target);
  };
}

export function SubscribeMessage(event: string): MethodDecorator {
  return (target: any, propertyKey: string | symbol) => {
    const existing: MessageHandlerMetadata[] = Reflect.getMetadata(WS_MESSAGE_KEY, target.constructor) || [];
    existing.push({ event, methodName: String(propertyKey) });
    Reflect.defineMetadata(WS_MESSAGE_KEY, existing, target.constructor);
  };
}

export function getGatewayMetadata(target: any): GatewayMetadata | undefined {
  return Reflect.getMetadata(WS_GATEWAY_KEY, target);
}

export function getMessageHandlers(target: any): MessageHandlerMetadata[] {
  return Reflect.getMetadata(WS_MESSAGE_KEY, target) || [];
}
