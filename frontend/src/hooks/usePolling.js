import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { TOKEN_KEY } from '../api/client';

function getSocketBaseUrl() {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  if (apiUrl.startsWith('/')) {
    return window.location.origin;
  }
  return apiUrl.replace(/\/api\/?$/, '');
}

/**
 * Keeps UI state synced in real time via Socket.IO `sync:update` events,
 * coalescing overlapping refreshes with `pendingRef` and keeping a 15s fallback.
 */
export function usePolling(fetcher, fallbackIntervalMs = 15000) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [connected, setConnected] = useState(false);
  const inFlightRef = useRef(false);
  const pendingRef = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlightRef.current) {
      pendingRef.current = true;
      return;
    }
    inFlightRef.current = true;
    try {
      const result = await fetcher();
      setData(result);
      setError('');
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load live data');
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      if (pendingRef.current) {
        pendingRef.current = false;
        refresh();
      }
    }
  }, [fetcher]);

  useEffect(() => {
    refresh();

    const token = localStorage.getItem(TOKEN_KEY);
    const socket = token
      ? io(getSocketBaseUrl(), {
          auth: { token },
          transports: ['websocket', 'polling'],
        })
      : null;

    if (socket) {
      socket.on('connect', () => setConnected(true));
      socket.on('disconnect', () => setConnected(false));
      socket.on('sync:update', () => {
        refresh();
      });
    }

    const fallbackTimer = setInterval(refresh, fallbackIntervalMs);

    return () => {
      clearInterval(fallbackTimer);
      if (socket) socket.disconnect();
    };
  }, [refresh, fallbackIntervalMs]);

  return { data, error, loading, lastUpdated, connected, refresh };
}
