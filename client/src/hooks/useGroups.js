import { useState, useEffect, useCallback } from 'react';
import * as api from '../services/api';

export function useGroups({ currentUser }) {
  const userId = currentUser?.id ?? null;
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadGroups = useCallback(async () => {
    if (!userId) {
      setGroups([]);
      setError(null);
      setLoading(false);
      return [];
    }
    try {
      setLoading(true);
      setError(null);
      const data = await api.getGroups();
      const list = Array.isArray(data) ? data : [];
      setGroups(list);
      return list;
    } catch (err) {
      setError(err?.message || 'Gagal memuat daftar grup.');
      return [];
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const upsertGroupLocal = useCallback((group) => {
    if (!group?.id) return;
    setGroups((prev) => {
      const exists = prev.some((g) => g.id === group.id);
      if (exists) return prev.map((g) => (g.id === group.id ? { ...g, ...group } : g));
      return [group, ...prev];
    });
  }, []);

  const removeGroupLocal = useCallback((groupId) => {
    setGroups((prev) => prev.filter((g) => g.id !== groupId));
  }, []);

  return {
    groups,
    loading,
    error,
    loadGroups,
    upsertGroupLocal,
    removeGroupLocal,
  };
}
