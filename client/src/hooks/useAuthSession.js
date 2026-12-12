import { useState, useEffect, useCallback, startTransition } from 'react';
import * as api from '../services/api';

export function useAuthSession({
  currentView,
  navigate,
  loadItems,
  purgePrivateItemsFromState,
  flushPendingDeletesNow,
  showToast,
  onResetPrivacyFilter,
}) {
  const [currentUser, setCurrentUser] = useState(null);

  // Initial Auth & Items Fetch
  useEffect(() => {
    const savedUser = api.getCurrentUser();
    if (savedUser?.isInitial && savedUser?.role === 'admin') {
      setCurrentUser(savedUser);
      startTransition(() => navigate('login', null, { replace: true }));
      api
        .getMe()
        .then((user) => {
          setCurrentUser(user);
          if (!(user.isInitial && user.role === 'admin')) {
            loadItems();
          }
        })
        .catch(() => {
          api.logout();
          setCurrentUser(null);
          purgePrivateItemsFromState();
          loadItems();
        });
      return;
    }

    if (savedUser) {
      setCurrentUser(savedUser);
      api
        .getMe()
        .then((user) => {
          setCurrentUser(user);
          if (user.isInitial && user.role === 'admin') {
            purgePrivateItemsFromState();
            startTransition(() => navigate('login', null, { replace: true }));
          }
        })
        .catch(() => {
          api.logout();
          setCurrentUser(null);
          purgePrivateItemsFromState();
          loadItems();
        });
    }
    loadItems();
  }, [loadItems, navigate, purgePrivateItemsFromState]);

  // Listen to 401 session expiry
  useEffect(() => {
    const handleUnauthorized = () => {
      api.logout();
      purgePrivateItemsFromState();
      startTransition(() => {
        setCurrentUser(null);
        onResetPrivacyFilter?.();
        if (currentView === 'admin') {
          navigate('dashboard', null, { replace: true });
        }
      });
      showToast('Sesi login telah berakhir. Silakan masuk kembali.', 'error');
      loadItems();
    };
    window.addEventListener('vaultra:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('vaultra:unauthorized', handleUnauthorized);
  }, [
    currentView,
    loadItems,
    navigate,
    onResetPrivacyFilter,
    purgePrivateItemsFromState,
    showToast,
  ]);

  const handleLoginSuccess = useCallback(
    (user, meta = null) => {
      startTransition(() => {
        setCurrentUser(user);
        navigate('dashboard', null, { replace: true });
      });
      if (meta?.isNewUser) {
        showToast(`Akun berhasil dibuat! Selamat datang, ${user.name || user.username}`, 'success');
      } else {
        const roleText = user.role === 'admin' ? 'Administrator' : 'Pengguna';
        showToast(`Selamat datang, ${user.name || user.username} (${roleText})`, 'success');
      }
      loadItems();
    },
    [loadItems, navigate, showToast]
  );

  const handleLogout = useCallback(() => {
    flushPendingDeletesNow();
    api.logout();
    purgePrivateItemsFromState();
    startTransition(() => {
      setCurrentUser(null);
      onResetPrivacyFilter?.();
      if (currentView === 'admin') {
        navigate('dashboard', null, { replace: true });
      }
    });
    showToast('Anda telah keluar dari akun', 'success');
    loadItems();
  }, [
    currentView,
    flushPendingDeletesNow,
    loadItems,
    navigate,
    onResetPrivacyFilter,
    purgePrivateItemsFromState,
    showToast,
  ]);

  const handleUserUpdated = useCallback(
    (updatedUser) => {
      if (!updatedUser) return;
      setCurrentUser(updatedUser);
      loadItems();
    },
    [loadItems]
  );

  return {
    currentUser,
    setCurrentUser,
    handleLoginSuccess,
    handleLogout,
    handleUserUpdated,
  };
}
