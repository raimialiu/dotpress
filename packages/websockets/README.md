# @dotpress/websockets

WebSocket support plugin for Dotpress. Real-time bidirectional communication via the `ws` library.

## Installation

```bash
npm install @dotpress/websockets @dotpress/core ws
```

## Usage

```typescript
import { websockets } from '@dotpress/websockets';

builder.use(websockets());

// After build:
app.ws('/chat', (socket, req) => {
  socket.on('message', (data) => {
    // Broadcast to all connected clients
    app.wsBroadcast('/chat', data);
  });
});
```

## Peer Dependencies

- `ws` ^8.0.0

## License

MIT
