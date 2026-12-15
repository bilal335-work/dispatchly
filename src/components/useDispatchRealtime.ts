"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveConnectionState } from "@/components/StatusBadge";

export function useDispatchRealtime({
  streamUrl,
  eventName,
  onEvent,
  fallbackPollMs = 15000,
}: {
  streamUrl: string;
  eventName: string;
  onEvent: () => void | Promise<void>;
  fallbackPollMs?: number;
}) {
  const [connectionState, setConnectionState] =
    useState<LiveConnectionState>("reconnecting");
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date>(() => new Date());
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    let active = true;
    let source: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const triggerRefresh = async () => {
      await onEventRef.current();
      if (active) {
        setLastUpdatedAt(new Date());
      }
    };

    const connect = () => {
      if (!active) return;
      if (typeof EventSource === "undefined") {
        setConnectionState("polling");
        return;
      }

      source = new EventSource(streamUrl);

      source.addEventListener("connected", () => {
        if (!active) return;
        setConnectionState("live");
      });

      source.addEventListener(eventName, () => {
        if (!active) return;
        void triggerRefresh();
      });

      source.onerror = () => {
        if (!active) return;
        setConnectionState("reconnecting");
        source?.close();
        source = null;
        if (!reconnectTimer) {
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connect();
          }, 4000);
        }
      };
    };

    connect();

    // Keep multi-tab or multi-worker views fresh even if SSE drops silently.
    const pollInterval = setInterval(() => {
      if (document.visibilityState === "visible") {
        void triggerRefresh();
      }
    }, fallbackPollMs);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void triggerRefresh();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      source?.close();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearInterval(pollInterval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [streamUrl, eventName, fallbackPollMs]);

  return {
    connectionState,
    lastUpdatedAt,
    markUpdatedNow: () => setLastUpdatedAt(new Date()),
  };
}
