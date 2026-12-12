import { useEffect, useRef } from 'react';
import {
  extractStandaloneUrl,
  extractFirstUrlInText,
  suggestTitleFromUrl,
} from '../utils/linkHelpers';

function isTypingInField() {
  const tag = document.activeElement?.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    Boolean(document.activeElement?.isContentEditable)
  );
}

export function useGlobalShortcuts({
  currentView,
  isAnyModalOpen,
  searchQuery,
  setSearchQuery,
  searchInputRef,
  onToggleCommandPalette,
  onNavigateView,
  onOpenAddModal,
  onOpenShortcuts,
  showToast,
}) {
  const gChordTimerRef = useRef(null);
  const gChordActiveRef = useRef(false);

  // PWA Web Share Target (?share_url=...&share_text=...&share_title=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const rawShareUrl = params.get('share_url') || '';
    const rawShareText = params.get('share_text') || '';
    const rawShareTitle = (params.get('share_title') || '').trim();

    if (!rawShareUrl && !rawShareText && !rawShareTitle) return;

    const sharedUrl =
      extractStandaloneUrl(rawShareUrl) ||
      extractFirstUrlInText(rawShareUrl) ||
      extractStandaloneUrl(rawShareText) ||
      extractFirstUrlInText(rawShareText);

    params.delete('share_url');
    params.delete('share_text');
    params.delete('share_title');
    const remainingSearch = params.toString();
    const nextUrl = `${window.location.pathname}${remainingSearch ? `?${remainingSearch}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);

    if (sharedUrl) {
      onOpenAddModal({
        title: rawShareTitle || suggestTitleFromUrl(sharedUrl),
        url: sharedUrl,
      });
      showToast('Tautan diterima dari menu berbagi - siap disimpan', 'success');
    }
  }, [onOpenAddModal, showToast]);

  // Global Keyboard Shortcuts ('Ctrl+K', '/', 'n', 'g b', 'g c', '?')
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (currentView === 'login') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onToggleCommandPalette();
        return;
      }

      if (isAnyModalOpen) return;

      if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        if (searchQuery) setSearchQuery('');
        else searchInputRef.current?.blur();
        return;
      }

      if (isTypingInField() || e.ctrlKey || e.metaKey || e.altKey) return;

      if (gChordActiveRef.current) {
        gChordActiveRef.current = false;
        if (gChordTimerRef.current) {
          clearTimeout(gChordTimerRef.current);
          gChordTimerRef.current = null;
        }
        const lower = e.key.toLowerCase();
        if (lower === 'b') {
          e.preventDefault();
          onNavigateView('dashboard');
          return;
        }
        if (lower === 'c') {
          e.preventDefault();
          onNavigateView('quicklinks');
          return;
        }
      }

      if (e.key === '/' && currentView === 'dashboard') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === 'n' && currentView === 'dashboard') {
        e.preventDefault();
        onOpenAddModal(null);
      } else if (e.key === '?') {
        e.preventDefault();
        onOpenShortcuts();
      } else if (e.key.toLowerCase() === 'g') {
        gChordActiveRef.current = true;
        if (gChordTimerRef.current) clearTimeout(gChordTimerRef.current);
        gChordTimerRef.current = setTimeout(() => {
          gChordActiveRef.current = false;
          gChordTimerRef.current = null;
        }, 1000);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (gChordTimerRef.current) clearTimeout(gChordTimerRef.current);
    };
  }, [
    currentView,
    isAnyModalOpen,
    searchQuery,
    setSearchQuery,
    searchInputRef,
    onToggleCommandPalette,
    onNavigateView,
    onOpenAddModal,
    onOpenShortcuts,
  ]);

  // Paste-to-Add URL shortcut on Dashboard
  useEffect(() => {
    const handlePaste = (e) => {
      if (currentView !== 'dashboard' || isAnyModalOpen || isTypingInField()) {
        return;
      }

      const extractedUrl = extractStandaloneUrl(e.clipboardData?.getData('text/plain'));
      if (!extractedUrl) return;

      e.preventDefault();
      onOpenAddModal({ url: extractedUrl, title: suggestTitleFromUrl(extractedUrl) });
      showToast('URL terdeteksi dari papan klip - siap disimpan', 'success');
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [currentView, isAnyModalOpen, onOpenAddModal, showToast]);
}
