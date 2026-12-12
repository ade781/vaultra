import React, { useState, useEffect } from 'react';
import { Lock, Eye, EyeOff, Check, AlertCircle, ShieldCheck, Crown } from 'lucide-react';
import * as api from '../../../services/api';

const INPUT_BASE_CLASS =
  'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] dark:bg-[#14110F] border border-[#C5B6A2] dark:border-[#463B33] text-[#1E1713] dark:text-[#F4F1EC] text-sm placeholder-[#746457] dark:placeholder-[#968B81] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus:border-[#9B5B22] dark:focus:border-[#E2B574] transition-colors duration-100';

export default function ProfileSettingsTab({
  currentUser,
  onUserUpdated,
  showToast,
  onClose,
  nameInputRef,
  isSaving,
  onSavingChange,
}) {
  const [name, setName] = useState(currentUser?.name || currentUser?.username || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  useEffect(() => {
    setName(currentUser?.name || currentUser?.username || '');
  }, [currentUser]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    setProfileError('');
    setProfileSuccess('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setProfileError('Nama tampilan wajib diisi.');
      nameInputRef?.current?.focus();
      return;
    }

    const wantsPasswordChange = Boolean(currentPassword || newPassword || confirmPassword);
    if (wantsPasswordChange) {
      if (!currentPassword) {
        setProfileError('Masukkan kata sandi saat ini untuk mengganti sandi.');
        return;
      }
      if (newPassword.length < 6) {
        setProfileError('Kata sandi baru minimal 6 karakter.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setProfileError('Konfirmasi kata sandi baru tidak cocok.');
        return;
      }
    }

    try {
      onSavingChange(true);
      const res = await api.updateMe({
        name: trimmedName,
        ...(wantsPasswordChange ? { currentPassword, newPassword } : {}),
      });

      if (res?.user) {
        onUserUpdated?.(res.user);
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      const msg = wantsPasswordChange
        ? 'Profil dan kata sandi berhasil diperbarui.'
        : 'Nama tampilan berhasil diperbarui.';
      setProfileSuccess(msg);
      showToast?.(msg, 'success');
    } catch (err) {
      setProfileError(err?.message || 'Gagal memperbarui profil akun.');
    } finally {
      onSavingChange(false);
    }
  };

  return (
    <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
      {/* Identity Summary Card */}
      <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F3ECE2]/90 dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25]">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm uppercase shrink-0 ${
              currentUser.role === 'admin'
                ? 'bg-[#EADBC8] text-[#6E3E14] dark:bg-[#2F251B] dark:text-[#E2B574]'
                : 'bg-[#E5EEF6] text-[#335A82] dark:bg-[#1D2835] dark:text-[#7AA7D4]'
            }`}
          >
            {currentUser.username ? currentUser.username.slice(0, 2) : 'US'}
          </div>
          <div className="min-w-0">
            <span className="text-sm font-bold text-[#1E1713] dark:text-[#F4F1EC] block truncate">
              {currentUser.name || currentUser.username}
            </span>
            <span className="text-xs font-mono text-[#746457] dark:text-[#968B81] block truncate">
              @{currentUser.username}
            </span>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0 ${
            currentUser.role === 'admin'
              ? 'bg-[#F5EAD9] text-[#844B1A] border-[#DFC7A5] dark:bg-[#2B2318] dark:text-[#E2B574] dark:border-[#4A3A24]'
              : 'bg-[#E7EFF7] text-[#345C84] border-[#C8D9EA] dark:bg-[#1A2532] dark:text-[#7AA7D4] dark:border-[#2E435A]'
          }`}
        >
          {currentUser.role === 'admin' ? (
            <>
              <Crown className="w-3.5 h-3.5" />
              <span>Admin</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Anggota</span>
            </>
          )}
        </span>
      </div>

      {profileError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#2D1719] border border-[#E4A5A8] dark:border-[#6B2C30] text-[#9B2226] dark:text-[#F5A8AB] text-xs font-medium flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{profileError}</span>
        </div>
      )}

      {profileSuccess && (
        <div
          role="status"
          className="p-3 rounded-xl bg-[#E5F2EB] dark:bg-[#152B21] border border-[#BEDDCB] dark:border-[#27523D] text-[#1F5E3F] dark:text-[#6CC496] text-xs font-medium flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0 stroke-[2.5]" />
          <span>{profileSuccess}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="account-display-name"
          className="block text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] mb-1.5 uppercase tracking-wider"
        >
          Nama Tampilan <span className="text-[#9B2226] dark:text-[#F5A8AB]">*</span>
        </label>
        <input
          id="account-display-name"
          ref={nameInputRef}
          type="text"
          maxLength={60}
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (profileError) setProfileError('');
          }}
          placeholder="Nama lengkap atau panggilan Anda"
          className={INPUT_BASE_CLASS}
        />
      </div>

      <div className="pt-2 border-t border-[#ECE4D8] dark:border-[#332B25] space-y-3.5">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
          <div>
            <h3 className="text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] uppercase tracking-wider">
              Ganti Kata Sandi (Opsional)
            </h3>
            <p className="text-[11px] text-[#746457] dark:text-[#968B81]">
              Kosongkan semua kolom sandi jika Anda hanya ingin mengubah nama tampilan.
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="account-current-password"
            className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1.5"
          >
            Kata Sandi Saat Ini
          </label>
          <div className="relative">
            <input
              id="account-current-password"
              type={showCurrentPwd ? 'text' : 'password'}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Masukkan kata sandi saat ini"
              className={`${INPUT_BASE_CLASS} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowCurrentPwd((prev) => !prev)}
              aria-label={showCurrentPwd ? 'Sembunyikan sandi saat ini' : 'Lihat sandi saat ini'}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#746457] hover:text-[#1E1713] dark:text-[#968B81] dark:hover:text-[#F4F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
            >
              {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="account-new-password"
              className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1.5"
            >
              Kata Sandi Baru (min. 6 karakter)
            </label>
            <div className="relative">
              <input
                id="account-new-password"
                type={showNewPwd ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className={`${INPUT_BASE_CLASS} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowNewPwd((prev) => !prev)}
                aria-label={showNewPwd ? 'Sembunyikan sandi baru' : 'Lihat sandi baru'}
                className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#746457] hover:text-[#1E1713] dark:text-[#968B81] dark:hover:text-[#F4F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
              >
                {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="account-confirm-password"
              className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1.5"
            >
              Konfirmasi Kata Sandi Baru
            </label>
            <div className="relative">
              <input
                id="account-confirm-password"
                type={showConfirmPwd ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi baru"
                className={`${INPUT_BASE_CLASS} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPwd((prev) => !prev)}
                aria-label={
                  showConfirmPwd ? 'Sembunyikan konfirmasi sandi' : 'Lihat konfirmasi sandi'
                }
                className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#746457] hover:text-[#1E1713] dark:text-[#968B81] dark:hover:text-[#F4F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
              >
                {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#ECE4D8] dark:border-[#332B25]">
        <button
          type="button"
          onClick={onClose}
          disabled={isSaving}
          className="min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#5B4D42] dark:text-[#C4B9AE] hover:text-[#1E1713] dark:hover:text-[#F4F1EC] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] border border-[#C5B6A2] dark:border-[#463B33] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
        >
          Tutup
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer disabled:opacity-55"
        >
          {isSaving ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-[#FFFFFF] dark:border-[#14110F] border-t-transparent rounded-full animate-spin" />
              <span>Menyimpan...</span>
            </>
          ) : (
            <>
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>Simpan Profil</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
