# @dotpress/websockets

WebSocket support plugin for Dotpress. Real-time bidirectional communication via the `ws` library.

## Installation

```bash
npm install @dotpress/websockets @dotpress/core ws
```

## Usage

```typescript
import {
  WebSocketGateway,
  SubscribeMessage,
  websockets,
  type WsContext,
} from '@dotpress/websockets';

@WebSocketGateway()
class ChatGateway {
  @SubscribeMessage('chat')
  onChat(context: WsContext) {
    context.connections.broadcast(JSON.stringify({
      event: 'chat',
      data: context.data,
    }));
  }
}

builder.use(websockets({
  path: '/chat',
  gateways: [ChatGateway],
}));
```

Clients send JSON messages in the form
`{"event":"chat","data":{"message":"Hello"}}`. Gateway handlers receive a
`WsContext` containing the client, connection manager, and decoded `data`.

The HTTP adapter must expose its underlying server during the plugin start
phase. The Fastify adapter currently satisfies this requirement.

## Peer Dependencies

- `ws` ^8.0.0

## License

MIT
