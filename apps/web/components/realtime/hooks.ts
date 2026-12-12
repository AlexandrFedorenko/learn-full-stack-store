'use client';

import { useEffect, useState } from 'react';
import { WsEvents, type ProductViewersPayload, type StockUpdatedPayload } from '@store/shared';
import { useSocket } from './RealtimeProvider';

/** Stock that updates live when anyone buys / an order expires / admin restocks */
export function useLiveStock(productId: string, initial: number) {
  const socket = useSocket();
  const [stock, setStock] = useState(initial);
  useEffect(() => {
    setStock(initial);
  }, [initial]);
  useEffect(() => {
    if (!socket) return;
    const onStock = (p: StockUpdatedPayload) => p.productId === productId && setStock(p.stock);
    socket.on(WsEvents.StockUpdated, onStock);
    return () => {
      socket.off(WsEvents.StockUpdated, onStock);
    };
  }, [socket, productId]);
  return stock;
}

/** "N people are viewing this right now" */
export function useProductViewers(productId: string) {
  const socket = useSocket();
  const [viewers, setViewers] = useState(0);
  useEffect(() => {
    if (!socket) return;
    const onViewers = (p: ProductViewersPayload) => p.productId === productId && setViewers(p.viewers);
    const join = () => socket.emit(WsEvents.JoinProduct, productId);
    socket.on(WsEvents.ProductViewers, onViewers);
    socket.on('connect', join);
    if (socket.connected) join();
    return () => {
      socket.emit(WsEvents.LeaveProduct, productId);
      socket.off(WsEvents.ProductViewers, onViewers);
      socket.off('connect', join);
    };
  }, [socket, productId]);
  return viewers;
}
