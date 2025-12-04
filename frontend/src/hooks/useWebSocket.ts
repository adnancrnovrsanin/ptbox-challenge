import { useEffect, useRef, useState, useCallback } from "react";
import { Client, IMessage } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { ScanUpdateMessage } from "../types/scan";

interface UseWebSocketOptions {
  onScanUpdate?: (update: ScanUpdateMessage) => void;
  scanId?: number;
}

export function useWebSocket({
  onScanUpdate,
  scanId,
}: UseWebSocketOptions = {}) {
  const [isConnected, setIsConnected] = useState(false);
  const clientRef = useRef<Client | null>(null);
  const subscriptionsRef = useRef<Map<string, { unsubscribe: () => void }>>(
    new Map()
  );

  const connect = useCallback(() => {
    if (clientRef.current?.active) return;

    const client = new Client({
      webSocketFactory: () => new SockJS("/ws"),
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      debug: (msg) => {
        if (process.env.NODE_ENV === "development") {
          console.log("STOMP:", msg);
        }
      },
      onConnect: () => {
        console.log("WebSocket connected");
        setIsConnected(true);

        // Subscribe to global scan updates
        const globalSub = client.subscribe(
          "/topic/scans",
          (message: IMessage) => {
            try {
              const update: ScanUpdateMessage = JSON.parse(message.body);
              onScanUpdate?.(update);
            } catch (e) {
              console.error("Error parsing scan update:", e);
            }
          }
        );
        subscriptionsRef.current.set("/topic/scans", globalSub);

        // Subscribe to specific scan if provided
        if (scanId) {
          const scanSub = client.subscribe(
            `/topic/scans/${scanId}`,
            (message: IMessage) => {
              try {
                const update: ScanUpdateMessage = JSON.parse(message.body);
                onScanUpdate?.(update);
              } catch (e) {
                console.error("Error parsing scan update:", e);
              }
            }
          );
          subscriptionsRef.current.set(`/topic/scans/${scanId}`, scanSub);
        }
      },
      onDisconnect: () => {
        console.log("WebSocket disconnected");
        setIsConnected(false);
      },
      onStompError: (frame) => {
        console.error("STOMP error:", frame);
        setIsConnected(false);
      },
    });

    clientRef.current = client;
    client.activate();
  }, [onScanUpdate, scanId]);

  const disconnect = useCallback(() => {
    subscriptionsRef.current.forEach((sub) => {
      try {
        sub.unsubscribe();
      } catch (e) {
        console.error("Error unsubscribing:", e);
      }
    });
    subscriptionsRef.current.clear();

    if (clientRef.current?.active) {
      clientRef.current.deactivate();
    }
    setIsConnected(false);
  }, []);

  const subscribeToScan = useCallback(
    (id: number, callback: (update: ScanUpdateMessage) => void) => {
      if (!clientRef.current?.active) return;

      const topic = `/topic/scans/${id}`;
      if (subscriptionsRef.current.has(topic)) {
        return; // Already subscribed
      }

      const sub = clientRef.current.subscribe(topic, (message: IMessage) => {
        try {
          const update: ScanUpdateMessage = JSON.parse(message.body);
          callback(update);
        } catch (e) {
          console.error("Error parsing scan update:", e);
        }
      });
      subscriptionsRef.current.set(topic, sub);
    },
    []
  );

  const unsubscribeFromScan = useCallback((id: number) => {
    const topic = `/topic/scans/${id}`;
    const sub = subscriptionsRef.current.get(topic);
    if (sub) {
      try {
        sub.unsubscribe();
      } catch (e) {
        console.error("Error unsubscribing:", e);
      }
      subscriptionsRef.current.delete(topic);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    isConnected,
    connect,
    disconnect,
    subscribeToScan,
    unsubscribeFromScan,
  };
}
