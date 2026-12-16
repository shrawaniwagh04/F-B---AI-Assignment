// Loads GET /cook/profile for the cook screens (COOK-S01 – S05).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../shared/api.js';

export function useCookProfile() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      setProfile(await api.get('/cook/profile'));
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => void reload(), [reload]);
  return { profile, error, reload, setProfile };
}
