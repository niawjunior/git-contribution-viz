"use client";

import { useEffect, useRef } from "react";
import { useCityStore } from "@/lib/store";
import type { GitEvent } from "@/lib/types";

export function useGitStream() {
  const setSnapshot = useCityStore((s) => s.setSnapshot);
  const setLoading = useCityStore((s) => s.setLoading);
  const setError = useCityStore((s) => s.setError);
  const setConnected = useCityStore((s) => s.setConnected);
  const pushEvent = useCityStore((s) => s.pushEvent);
  const activeRepoId = useCityStore((s) => s.activeRepoId);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    // Close old SSE connection on repo switch
    eventSourceRef.current?.close();
    setLoading(true);

    // Fetch snapshot for the active repo
    fetch(`/api/git/snapshot?repo=${activeRepoId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          setSnapshot(data);
        }
      })
      .catch((err) => setError(err.message));

    // Open SSE connection with repo param
    const connectSSE = () => {
      const es = new EventSource(`/api/git/stream?repo=${activeRepoId}`);
      eventSourceRef.current = es;

      es.onopen = () => {
        setConnected(true);
      };

      es.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as GitEvent;
          if (parsed.type !== "heartbeat") {
            pushEvent(parsed);
          }
        } catch {
          // ignore parse errors
        }
      };

      es.onerror = () => {
        setConnected(false);
        es.close();
        setTimeout(connectSSE, 3000);
      };
    };

    connectSSE();

    return () => {
      eventSourceRef.current?.close();
    };
  }, [activeRepoId, setSnapshot, setLoading, setError, setConnected, pushEvent]);
}
