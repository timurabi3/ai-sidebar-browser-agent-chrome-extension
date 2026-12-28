import { useCallback, useEffect, useRef, useState } from 'react';
import { sendSettingsRpc, type SettingsRpc } from '../../lib/messaging';
import type { Settings } from '../../lib/types';

// Hook backing the settings screen. Talks to the worker over the one-shot
// settings RPC (separate from the streaming port). This is the only place the
// UI ever holds raw API keys, and only because the user is actively editing them.
export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [keyedProviderIds, setKeyedProviderIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Every RPC returns the complete settings object. A late reply must not
  // replace a more recent edit, even when two different controls changed.
  const latest = useRef(0);
  const request = useCallback(async (message: SettingsRpc) => {
    const id = ++latest.current;
    try {
      const result = await sendSettingsRpc(message);
      if (id === latest.current) {
        if (result.ok) {
          setSettings(result.settings);
          setKeyedProviderIds(result.keyedProviderIds ?? []);
        }
        setError(result.ok ? null : result.error);
      }
      return result.ok;
    } catch {
      if (id === latest.current) setError('Settings unavailable. Reopen the panel and try again.');
      return false;
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    await request({ type: 'settings:get' });
    setLoading(false);
  }, [request]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = useCallback(async (patch: Partial<Settings>) => {
    // Controlled inputs must reflect every keystroke before the worker replies.
    setSettings(current => current ? { ...current, ...patch } : current);
    await request({ type: 'settings:update', patch });
  }, [request]);

  const setKey = useCallback(async (providerId: string, apiKey: string) => {
    return request({ type: 'settings:setKey', providerId, apiKey });
  }, [request]);

  const clearKey = useCallback(async (providerId: string) => {
    await request({ type: 'settings:clearKey', providerId });
  }, [request]);

  // Patch non-secret provider config (baseUrl, extraHeaders) — never the key.
  const setProviderConfig = useCallback(
    async (providerId: string, config: { baseUrl?: string }) => {
      await request({
        type: 'settings:setProviderConfig',
        providerId,
        config,
      });
    },
    [request],
  );

  const clearOAuth = useCallback(async (providerId: string) => {
    await request({ type: 'settings:clearOAuth', providerId });
  }, [request]);

  // Trigger the interactive sign-in flow (runs in the worker). Returns true on
  // success so the caller can reflect connect state; sets error otherwise.
  const signIn = useCallback(
    async (providerId: string, clientId?: string): Promise<boolean> => {
      setError(null);
      return request({ type: 'settings:signIn', providerId, clientId });
    },
    [request],
  );

  return {
    settings,
    keyedProviderIds,
    loading,
    error,
    reload: load,
    update,
    setKey,
    clearKey,
    setProviderConfig,
    signIn,
    clearOAuth,
  };
}
