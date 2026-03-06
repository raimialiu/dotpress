export interface WsClient {
  id: string;
  send(data: string | Buffer): void;
  close(code?: number, reason?: string): void;
  readonly readyState: number;
}

export class ConnectionManager {
  private connections: Map<string, WsClient> = new Map();
  private rooms: Map<string, Set<string>> = new Map();
  private clientRooms: Map<string, Set<string>> = new Map();

  add(client: WsClient): void {
    this.connections.set(client.id, client);
    this.clientRooms.set(client.id, new Set());
  }

  remove(clientId: string): void {
    // Remove from all rooms
    const rooms = this.clientRooms.get(clientId);
    if (rooms) {
      for (const room of rooms) {
        this.rooms.get(room)?.delete(clientId);
        if (this.rooms.get(room)?.size === 0) {
          this.rooms.delete(room);
        }
      }
    }
    this.clientRooms.delete(clientId);
    this.connections.delete(clientId);
  }

  get(clientId: string): WsClient | undefined {
    return this.connections.get(clientId);
  }

  getAll(): WsClient[] {
    return Array.from(this.connections.values());
  }

  get count(): number {
    return this.connections.size;
  }

  join(clientId: string, room: string): void {
    if (!this.rooms.has(room)) {
      this.rooms.set(room, new Set());
    }
    this.rooms.get(room)!.add(clientId);
    this.clientRooms.get(clientId)?.add(room);
  }

  leave(clientId: string, room: string): void {
    this.rooms.get(room)?.delete(clientId);
    if (this.rooms.get(room)?.size === 0) {
      this.rooms.delete(room);
    }
    this.clientRooms.get(clientId)?.delete(room);
  }

  getRoomClients(room: string): WsClient[] {
    const clientIds = this.rooms.get(room);
    if (!clientIds) return [];
    return Array.from(clientIds)
      .map((id) => this.connections.get(id))
      .filter((c): c is WsClient => c !== undefined);
  }

  getClientRooms(clientId: string): string[] {
    return Array.from(this.clientRooms.get(clientId) || []);
  }

  broadcast(data: string, excludeId?: string): void {
    for (const [id, client] of this.connections) {
      if (id !== excludeId && client.readyState === 1) {
        client.send(data);
      }
    }
  }

  broadcastToRoom(room: string, data: string, excludeId?: string): void {
    const clients = this.getRoomClients(room);
    for (const client of clients) {
      if (client.id !== excludeId && client.readyState === 1) {
        client.send(data);
      }
    }
  }
}
