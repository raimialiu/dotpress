import { describe, it, expect } from 'vitest';
import { ConnectionManager, type WsClient } from '../connection.js';

function createMockClient(id: string): WsClient {
  const sent: string[] = [];
  return {
    id,
    send: (data: string | Buffer) => sent.push(String(data)),
    close: () => {},
    readyState: 1,
    _sent: sent,
  } as any;
}

describe('ConnectionManager', () => {
  it('should add and remove connections', () => {
    const mgr = new ConnectionManager();
    const client = createMockClient('c1');

    mgr.add(client);
    expect(mgr.count).toBe(1);
    expect(mgr.get('c1')).toBe(client);

    mgr.remove('c1');
    expect(mgr.count).toBe(0);
    expect(mgr.get('c1')).toBeUndefined();
  });

  it('should manage rooms', () => {
    const mgr = new ConnectionManager();
    const c1 = createMockClient('c1');
    const c2 = createMockClient('c2');
    const c3 = createMockClient('c3');

    mgr.add(c1);
    mgr.add(c2);
    mgr.add(c3);

    mgr.join('c1', 'room1');
    mgr.join('c2', 'room1');
    mgr.join('c3', 'room2');

    expect(mgr.getRoomClients('room1')).toHaveLength(2);
    expect(mgr.getRoomClients('room2')).toHaveLength(1);
    expect(mgr.getClientRooms('c1')).toEqual(['room1']);

    mgr.leave('c1', 'room1');
    expect(mgr.getRoomClients('room1')).toHaveLength(1);
  });

  it('should broadcast to all clients', () => {
    const mgr = new ConnectionManager();
    const c1 = createMockClient('c1');
    const c2 = createMockClient('c2');

    mgr.add(c1);
    mgr.add(c2);

    mgr.broadcast('hello');
    expect((c1 as any)._sent).toEqual(['hello']);
    expect((c2 as any)._sent).toEqual(['hello']);
  });

  it('should broadcast excluding sender', () => {
    const mgr = new ConnectionManager();
    const c1 = createMockClient('c1');
    const c2 = createMockClient('c2');

    mgr.add(c1);
    mgr.add(c2);

    mgr.broadcast('hello', 'c1');
    expect((c1 as any)._sent).toEqual([]);
    expect((c2 as any)._sent).toEqual(['hello']);
  });

  it('should broadcast to room', () => {
    const mgr = new ConnectionManager();
    const c1 = createMockClient('c1');
    const c2 = createMockClient('c2');
    const c3 = createMockClient('c3');

    mgr.add(c1);
    mgr.add(c2);
    mgr.add(c3);

    mgr.join('c1', 'room1');
    mgr.join('c2', 'room1');

    mgr.broadcastToRoom('room1', 'room-msg');
    expect((c1 as any)._sent).toEqual(['room-msg']);
    expect((c2 as any)._sent).toEqual(['room-msg']);
    expect((c3 as any)._sent).toEqual([]);
  });

  it('should remove client from rooms on disconnect', () => {
    const mgr = new ConnectionManager();
    const c1 = createMockClient('c1');

    mgr.add(c1);
    mgr.join('c1', 'room1');
    mgr.join('c1', 'room2');

    expect(mgr.getClientRooms('c1')).toHaveLength(2);

    mgr.remove('c1');
    expect(mgr.getRoomClients('room1')).toHaveLength(0);
    expect(mgr.getRoomClients('room2')).toHaveLength(0);
  });
});
