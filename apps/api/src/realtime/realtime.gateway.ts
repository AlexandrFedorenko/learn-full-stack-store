import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import {
  OrderStatusPayload,
  ProductViewersPayload,
  SaleCreatedPayload,
  StockUpdatedPayload,
  WsEvents,
} from '@store/shared';
import type { Server, Socket } from 'socket.io';

const productRoom = (id: string) => `product:${id}`;
const isUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v);

/**
 * Socket.IO gateway.
 * Rooms: `user:<id>` (personal events), `admin` (sales feed), `product:<id>` (live viewers).
 * Anonymous visitors may connect too: they get stock updates and viewer counts.
 */
@WebSocketGateway({
  cors: { origin: process.env.WEB_URL ?? 'http://localhost:3000', credentials: true },
})
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(RealtimeGateway.name);
  @WebSocketServer() server: Server;

  constructor(private readonly jwt: JwtService) {}

  afterInit(server: Server) {
    // Keep viewer counters correct when a socket leaves while still in product rooms
    server.on('connection', (socket) => {
      socket.on('disconnecting', () => {
        for (const room of socket.rooms) {
          if (room.startsWith('product:')) setImmediate(() => this.broadcastViewers(room.slice(8)));
        }
      });
    });
  }

  async handleConnection(socket: Socket) {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return;
    try {
      const p = await this.jwt.verifyAsync<{ sub: string; role: string; typ?: string }>(token);
      if (p.typ !== 'ws') throw new Error('wrong token type');
      socket.data.userId = p.sub;
      await socket.join(`user:${p.sub}`);
      if (p.role === 'ADMIN') await socket.join('admin');
    } catch (e) {
      this.logger.debug(`Socket ${socket.id} sent an invalid token: ${e}`);
    }
  }

  @SubscribeMessage(WsEvents.JoinProduct)
  async joinProduct(@ConnectedSocket() socket: Socket, @MessageBody() productId: unknown) {
    if (!isUuid(productId)) return;
    await socket.join(productRoom(productId));
    await this.broadcastViewers(productId);
  }

  @SubscribeMessage(WsEvents.LeaveProduct)
  async leaveProduct(@ConnectedSocket() socket: Socket, @MessageBody() productId: unknown) {
    if (!isUuid(productId)) return;
    await socket.leave(productRoom(productId));
    await this.broadcastViewers(productId);
  }

  private async broadcastViewers(productId: string) {
    const sockets = await this.server.in(productRoom(productId)).fetchSockets();
    const payload: ProductViewersPayload = { productId, viewers: sockets.length };
    this.server.to(productRoom(productId)).emit(WsEvents.ProductViewers, payload);
  }

  /* ---- emitters used by domain services ---- */

  stockUpdated(payload: StockUpdatedPayload) {
    this.server?.emit(WsEvents.StockUpdated, payload);
  }

  orderStatus(userId: string, payload: OrderStatusPayload) {
    this.server?.to(`user:${userId}`).emit(WsEvents.OrderStatus, payload);
  }

  saleCreated(payload: SaleCreatedPayload) {
    this.server?.to('admin').emit(WsEvents.SaleCreated, payload);
  }
}
