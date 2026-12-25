import React, { useState, useCallback } from 'react';
import {
  UsersRound,
  Plus,
  KeyRound,
  Copy,
  Check,
  ShieldCheck,
  UserPlus,
  UserMinus,
  LogOut,
  Trash2,
  Settings,
  Loader2,
  Crown,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import PageHeader from '../layout/PageHeader';
import WoodcraftLoader from '../ui/WoodcraftLoader';
import * as api from '../../services/api';
import { copyToClipboardSafe } from '../../utils/clipboardHelper';

const INPUT_CLASS =
  'w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C5B6A2] bg-[#F3ECE2]/65 text-sm text-[#1E1713] placeholder-[#746457] focus:bg-[#FFFDF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] focus:border-[#9B5B22] dark:border-[#463B33] dark:bg-[#14110F] dark:text-[#F4F1EC] dark:placeholder-[#968B81] dark:focus:bg-[#171311] dark:focus-visible:ring-[#E2B574] dark:focus:border-[#E2B574] transition-colors duration-100';

export default function GroupsPage({
  currentUser = null,
  groups = [],
  loading = false,
  error = null,
  onReloadGroups,
  onGroupsChanged,
  onNavigateLogin,
  showToast,
}) {
  const [activeTab, setActiveTab] = useState('create');
  const [createName, setCreateName] = useState('');
  const [createCode, setCreateCode] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createAllowAdd, setCreateAllowAdd] = useState(true);
  const [createAllowManage, setCreateAllowManage] = useState(false);
  const [creating, setCreating] = useState(false);

  const [joinIdentifier, setJoinIdentifier] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [joining, setJoining] = useState(false);

  const [copiedCodeId, setCopiedCodeId] = useState(null);
  const [expandedGroupId, setExpandedGroupId] = useState(null);
  const [membersByGroup, setMembersByGroup] = useState({});
  const [loadingMembersId, setLoadingMembersId] = useState(null);
  const [addMemberUser, setAddMemberUser] = useState('');
  const [addingMember, setAddingMember] = useState(false);

  const [editingSettingsId, setEditingSettingsId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editAllowAdd, setEditAllowAdd] = useState(true);
  const [editAllowManage, setEditAllowManage] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [deletingGroupId, setDeletingGroupId] = useState(null);

  const handleCopyCode = async (group) => {
    const ok = await copyToClipboardSafe(group.code);
    if (ok) {
      setCopiedCodeId(group.id);
      showToast?.(`Kode grup "${group.code}" tersalin`, 'success');
      setTimeout(() => setCopiedCodeId((cur) => (cur === group.id ? null : cur)), 1800);
    } else {
      showToast?.('Gagal menyalin kode grup', 'error');
    }
  };

  const fetchMembers = useCallback(
    async (groupId) => {
      try {
        setLoadingMembersId(groupId);
        const data = await api.getGroupMembers(groupId);
        setMembersByGroup((prev) => ({ ...prev, [groupId]: Array.isArray(data) ? data : [] }));
      } catch (err) {
        showToast?.(err.message || 'Gagal memuat anggota grup', 'error');
      } finally {
        setLoadingMembersId((cur) => (cur === groupId ? null : cur));
      }
    },
    [showToast]
  );

  const handleToggleExpand = (group) => {
    if (expandedGroupId === group.id) {
      setExpandedGroupId(null);
      setEditingSettingsId(null);
      return;
    }
    setExpandedGroupId(group.id);
    setAddMemberUser('');
    setEditingSettingsId(null);
    fetchMembers(group.id);
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!createName.trim() || createPassword.length < 6 || creating) return;
    try {
      setCreating(true);
      const created = await api.createGroup({
        name: createName.trim(),
        code: createCode.trim() || undefined,
        password: createPassword,
        allowMemberCreate: createAllowAdd,
        allowMemberManageAll: createAllowManage,
      });
      setCreateName('');
      setCreateCode('');
      setCreatePassword('');
      setCreateAllowAdd(true);
      setCreateAllowManage(false);
      await onReloadGroups?.();
      onGroupsChanged?.();
      showToast?.(`Grup "${created.name}" berhasil dibuat`, 'success');
    } catch (err) {
      showToast?.(err.message || 'Gagal membuat grup', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinGroup = async (e) => {
    e.preventDefault();
    if (!joinIdentifier.trim() || joinPassword.length < 6 || joining) return;
    try {
      setJoining(true);
      const joined = await api.joinGroup({
        identifier: joinIdentifier.trim(),
        password: joinPassword,
      });
      setJoinIdentifier('');
      setJoinPassword('');
      await onReloadGroups?.();
      onGroupsChanged?.();
      showToast?.(`Berhasil bergabung ke grup "${joined.name}"`, 'success');
    } catch (err) {
      showToast?.(err.message || 'Gagal bergabung ke grup', 'error');
    } finally {
      setJoining(false);
    }
  };

  const handleAddMember = async (e, groupId) => {
    e.preventDefault();
    const cleaned = addMemberUser.trim().replace(/^@/, '');
    if (!cleaned || addingMember) return;
    try {
      setAddingMember(true);
      await api.addGroupMember(groupId, cleaned);
      setAddMemberUser('');
      await Promise.all([fetchMembers(groupId), onReloadGroups?.()]);
      showToast?.(`@${cleaned} ditambahkan ke grup`, 'success');
    } catch (err) {
      showToast?.(err.message || 'Gagal menambahkan anggota', 'error');
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async (group, member) => {
    const isSelf = currentUser && member.id === currentUser.id;
    const msg = isSelf
      ? `Keluar dari grup "${group.name}"?`
      : `Keluarkan @${member.username} dari grup "${group.name}"?`;
    if (!window.confirm(msg)) return;
    try {
      await api.removeGroupMember(group.id, member.id);
      if (isSelf) {
        setExpandedGroupId(null);
        await onReloadGroups?.();
        onGroupsChanged?.();
        showToast?.(`Anda keluar dari grup "${group.name}"`, 'success');
      } else {
        await Promise.all([fetchMembers(group.id), onReloadGroups?.()]);
        showToast?.(`@${member.username} dikeluarkan dari grup`, 'success');
      }
    } catch (err) {
      showToast?.(err.message || 'Gagal memperbarui keanggotaan', 'error');
    }
  };

  const handleStartEditSettings = (group) => {
    setEditingSettingsId(group.id);
    setEditName(group.name);
    setEditPassword('');
    setEditAllowAdd(Boolean(group.allowMemberCreate));
    setEditAllowManage(Boolean(group.allowMemberManageAll));
  };

  const handleSaveSettings = async (e, groupId) => {
    e.preventDefault();
    if (!editName.trim() || savingSettings) return;
    if (editPassword && editPassword.length < 6) {
      showToast?.('Password baru minimal 6 karakter', 'error');
      return;
    }
    try {
      setSavingSettings(true);
      await api.updateGroup(groupId, {
        name: editName.trim(),
        ...(editPassword ? { password: editPassword } : {}),
        allowMemberCreate: editAllowAdd,
        allowMemberManageAll: editAllowManage,
      });
      setEditingSettingsId(null);
      setEditPassword('');
      await onReloadGroups?.();
      onGroupsChanged?.();
      showToast?.('Pengaturan grup diperbarui', 'success');
    } catch (err) {
      showToast?.(err.message || 'Gagal menyimpan pengaturan grup', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteGroup = async (group) => {
    const ok = window.confirm(
      `Hapus grup "${group.name}"?\n\nItem, catatan link, dan file di dalam grup ini tidak terhapus, tetapi otomatis diubah menjadi Privat.`
    );
    if (!ok) return;
    try {
      setDeletingGroupId(group.id);
      await api.deleteGroup(group.id);
      setExpandedGroupId(null);
      await onReloadGroups?.();
      onGroupsChanged?.();
      showToast?.(`Grup "${group.name}" dihapus (isi diubah ke Privat)`, 'success');
    } catch (err) {
      showToast?.(err.message || 'Gagal menghapus grup', 'error');
    } finally {
      setDeletingGroupId(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Grup Berbagi"
        description="Buat atau gabung grup memakai password untuk berbagi tautan, catatan, dan file bersama anggota."
        count={currentUser ? groups.length : 0}
        countLabel="Grup Aktif"
        isRefreshing={loading && groups.length > 0}
      />

      {!currentUser ? (
        <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] p-8 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#EFE9DF] dark:bg-[#29231F] border border-[#DFD5C6] dark:border-[#463B33] flex items-center justify-center">
            <UsersRound className="w-6 h-6 text-[#9B5B22] dark:text-[#E2B574]" />
          </div>
          <h2 className="font-display text-lg font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
            Masuk untuk Mengelola Grup
          </h2>
          <p className="text-xs sm:text-sm text-[#5B4D42] dark:text-[#C4B9AE] max-w-md mx-auto">
            Fitur grup berlaku terpadu untuk Brankas Utama, Catatan Link, dan Catatan File. Masuk
            terlebih dahulu untuk membuat grup baru atau bergabung menggunakan password.
          </p>
          {onNavigateLogin && (
            <button
              type="button"
              onClick={onNavigateLogin}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-white dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] text-sm font-semibold cursor-pointer transition-colors duration-100"
            >
              Masuk ke Akun
            </button>
          )}
        </section>
      ) : (
        <>
          {/* Create / Join Group Card */}
          <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] p-4 sm:p-5 space-y-4">
            <div
              role="tablist"
              aria-label="Aksi grup"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFE9DF] dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'create'}
                onClick={() => setActiveTab('create')}
                className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-100 ${
                  activeTab === 'create'
                    ? 'bg-[#FFFDF9] text-[#1E1713] border border-[#DFD5C6] dark:bg-[#29231F] dark:text-[#F4F1EC] dark:border-[#463B33]'
                    : 'text-[#5B4D42] dark:text-[#C4B9AE] border border-transparent'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Buat Grup</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'join'}
                onClick={() => setActiveTab('join')}
                className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-100 ${
                  activeTab === 'join'
                    ? 'bg-[#FFFDF9] text-[#1E1713] border border-[#DFD5C6] dark:bg-[#29231F] dark:text-[#F4F1EC] dark:border-[#463B33]'
                    : 'text-[#5B4D42] dark:text-[#C4B9AE] border border-transparent'
                }`}
              >
                <KeyRound className="w-4 h-4" />
                <span>Gabung Grup</span>
              </button>
            </div>

            {activeTab === 'create' ? (
              <form onSubmit={handleCreateGroup} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="group-create-name" className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1">
                      Nama Grup
                    </label>
                    <input
                      id="group-create-name"
                      type="text"
                      maxLength={80}
                      required
                      value={createName}
                      onChange={(e) => setCreateName(e.target.value)}
                      placeholder="Mis. Tim Desain"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label htmlFor="group-create-code" className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1">
                      Kode Grup (opsional)
                    </label>
                    <input
                      id="group-create-code"
                      type="text"
                      maxLength={40}
                      value={createCode}
                      onChange={(e) => setCreateCode(e.target.value)}
                      placeholder="otomatis dari nama"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div>
                    <label htmlFor="group-create-password" className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1">
                      Password Grup (min 6 karakter)
                    </label>
                    <input
                      id="group-create-password"
                      type="password"
                      minLength={6}
                      maxLength={128}
                      required
                      value={createPassword}
                      onChange={(e) => setCreatePassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#5B4D42] dark:text-[#C4B9AE]">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={createAllowAdd}
                        onChange={(e) => setCreateAllowAdd(e.target.checked)}
                        className="w-4 h-4 accent-[#9B5B22] dark:accent-[#E2B574]"
                      />
                      <span>Anggota boleh tambah item/file</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={createAllowManage}
                        onChange={(e) => setCreateAllowManage(e.target.checked)}
                        className="w-4 h-4 accent-[#9B5B22] dark:accent-[#E2B574]"
                      />
                      <span>Anggota boleh edit/hapus milik orang lain</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={creating || !createName.trim() || createPassword.length < 6}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-white dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer transition-colors duration-100 shrink-0"
                  >
                    {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    <span>Buat Grup</span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleJoinGroup} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
                <div>
                  <label htmlFor="group-join-id" className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1">
                    Nama atau Kode Grup
                  </label>
                  <input
                    id="group-join-id"
                    type="text"
                    required
                    value={joinIdentifier}
                    onChange={(e) => setJoinIdentifier(e.target.value)}
                    placeholder="Contoh: tim-desain"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="group-join-password" className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1">
                    Password Grup
                  </label>
                  <input
                    id="group-join-password"
                    type="password"
                    minLength={6}
                    required
                    value={joinPassword}
                    onChange={(e) => setJoinPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className={INPUT_CLASS}
                  />
                </div>
                <button
                  type="submit"
                  disabled={joining || !joinIdentifier.trim() || joinPassword.length < 6}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-white dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer transition-colors duration-100"
                >
                  {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                  <span>Gabung</span>
                </button>
              </form>
            )}
          </section>

          {error && (
            <div className="p-4 rounded-2xl bg-[#FDF2F2] border border-[#E4A5A8] text-[#9B2226] dark:bg-[#2D1719] dark:border-[#6B2C30] dark:text-[#F5A8AB] text-xs sm:text-sm flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && groups.length === 0 ? (
            <WoodcraftLoader size="md" label="Memuat daftar grup..." className="py-10" />
          ) : groups.length === 0 ? (
            <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] p-8 text-center space-y-1.5">
              <p className="font-display text-base font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
                Belum tergabung di grup mana pun
              </p>
              <p className="text-xs sm:text-sm text-[#5B4D42] dark:text-[#C4B9AE]">
                Buat grup baru atau masukkan kode/nama serta password grup di formulir atas.
              </p>
            </section>
          ) : (
            <div className="space-y-3">
              {groups.map((group) => {
                const isExpanded = expandedGroupId === group.id;
                const canAdminGroup = Boolean(group.isOwner || currentUser.role === 'admin');
                const members = membersByGroup[group.id] || [];
                const isEditingSettings = editingSettingsId === group.id;

                return (
                  <article
                    key={group.id}
                    className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] overflow-hidden shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)]"
                  >
                    <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-base sm:text-lg font-semibold text-[#1E1713] dark:text-[#F4F1EC] truncate">
                            {group.name}
                          </h2>
                          {group.isOwner ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EADBC8] text-[#6E3E14] dark:bg-[#2F251B] dark:text-[#E2B574]">
                              <Crown className="w-3 h-3" />
                              <span>Pemilik</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E7EFF7] text-[#284D72] dark:bg-[#192431] dark:text-[#8FB7DF]">
                              <ShieldCheck className="w-3 h-3" />
                              <span>Anggota</span>
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B4D42] dark:text-[#C4B9AE]">
                          <button
                            type="button"
                            onClick={() => handleCopyCode(group)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F3ECE2] dark:bg-[#14110F] border border-[#E5DBC9] dark:border-[#3D332B] font-mono text-[11px] text-[#345C84] dark:text-[#7AA7D4] hover:underline cursor-pointer"
                            title="Salin kode grup"
                          >
                            <span>{group.code}</span>
                            {copiedCodeId === group.id ? (
                              <Check className="w-3 h-3 text-[#1F5E3F] dark:text-[#6CC496]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                          <span>· {group.memberCount} anggota</span>
                          <span>· {group.allowMemberCreate ? 'Boleh tambah' : 'Tambah: pemilik'}</span>
                          <span>· {group.allowMemberManageAll ? 'Kelola bersama' : 'Edit: milik sendiri'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleExpand(group)}
                          className="min-h-[40px] px-3.5 rounded-xl bg-[#EFE9DF] hover:bg-[#E6D8C5] dark:bg-[#29231F] dark:hover:bg-[#332B25] border border-[#C5B6A2] dark:border-[#463B33] text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-100"
                        >
                          <span>Kelola</span>
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-[#ECE4D8] dark:border-[#332B25] bg-[#FAF6EF]/80 dark:bg-[#171311] p-4 sm:p-5 space-y-4">
                        {/* Member list */}
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5B4D42] dark:text-[#C4B9AE]">
                              Daftar Anggota
                            </h3>
                            {canAdminGroup && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isEditingSettings ? setEditingSettingsId(null) : handleStartEditSettings(group)
                                  }
                                  className="min-h-[36px] px-3 rounded-lg border border-[#C5B6A2] dark:border-[#463B33] bg-[#FFFDF9] dark:bg-[#201B18] text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-100"
                                >
                                  <Settings className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574]" />
                                  <span>{isEditingSettings ? 'Tutup Pengaturan' : 'Atur Izin & Password'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteGroup(group)}
                                  disabled={deletingGroupId === group.id}
                                  className="min-h-[36px] px-3 rounded-lg border border-[#E4A5A8] dark:border-[#6B2C30] bg-[#FDF2F2] dark:bg-[#2D1719] text-xs font-semibold text-[#9B2226] dark:text-[#F5A8AB] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors duration-100"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Hapus Grup</span>
                                </button>
                              </div>
                            )}
                          </div>

                          {isEditingSettings && canAdminGroup && (
                            <form
                              onSubmit={(e) => handleSaveSettings(e, group.id)}
                              className="p-3.5 rounded-xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] space-y-3"
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1">
                                    Nama Grup
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={80}
                                    required
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className={INPUT_CLASS}
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1">
                                    Ganti Password (kosongkan jika tetap)
                                  </label>
                                  <input
                                    type="password"
                                    minLength={6}
                                    value={editPassword}
                                    onChange={(e) => setEditPassword(e.target.value)}
                                    placeholder="Password baru min 6 karakter"
                                    className={INPUT_CLASS}
                                  />
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-4 text-xs text-[#5B4D42] dark:text-[#C4B9AE]">
                                  <label className="inline-flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={editAllowAdd}
                                      onChange={(e) => setEditAllowAdd(e.target.checked)}
                                      className="w-4 h-4 accent-[#9B5B22] dark:accent-[#E2B574]"
                                    />
                                    <span>Anggota boleh tambah item/file</span>
                                  </label>
                                  <label className="inline-flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={editAllowManage}
                                      onChange={(e) => setEditAllowManage(e.target.checked)}
                                      className="w-4 h-4 accent-[#9B5B22] dark:accent-[#E2B574]"
                                    />
                                    <span>Anggota boleh edit/hapus milik orang lain</span>
                                  </label>
                                </div>
                                <button
                                  type="submit"
                                  disabled={savingSettings}
                                  className="min-h-[40px] px-4 rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-white dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors duration-100"
                                >
                                  {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}
                                </button>
                              </div>
                            </form>
                          )}

                          {canAdminGroup && (
                            <form
                              onSubmit={(e) => handleAddMember(e, group.id)}
                              className="flex flex-col sm:flex-row gap-2"
                            >
                              <input
                                type="text"
                                value={addMemberUser}
                                onChange={(e) => setAddMemberUser(e.target.value)}
                                placeholder="Tambah anggota via @username..."
                                aria-label="Tambah anggota lewat username"
                                className={`${INPUT_CLASS} flex-1`}
                              />
                              <button
                                type="submit"
                                disabled={addingMember || !addMemberUser.trim()}
                                className="min-h-[44px] px-4 rounded-xl bg-[#EFE9DF] hover:bg-[#E6D8C5] dark:bg-[#29231F] dark:hover:bg-[#332B25] border border-[#C5B6A2] dark:border-[#463B33] text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 transition-colors duration-100 shrink-0"
                              >
                                <UserPlus className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
                                <span>Tambah Anggota</span>
                              </button>
                            </form>
                          )}

                          {loadingMembersId === group.id ? (
                            <p className="text-xs text-[#746457] dark:text-[#968B81] py-2 inline-flex items-center gap-2">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Memuat anggota...</span>
                            </p>
                          ) : (
                            <ul className="divide-y divide-[#ECE4D8] dark:divide-[#332B25] rounded-xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] overflow-hidden">
                              {members.map((member) => {
                                const isSelf = currentUser && member.id === currentUser.id;
                                const canRemove = !member.isOwner && (canAdminGroup || isSelf);
                                return (
                                  <li
                                    key={member.id}
                                    className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm"
                                  >
                                    <div className="min-w-0 flex items-center gap-2">
                                      <span className="font-semibold text-[#1E1713] dark:text-[#F4F1EC] truncate">
                                        {member.name}
                                      </span>
                                      <span className="font-mono text-[11px] text-[#746457] dark:text-[#B5A99D]">
                                        @{member.username}
                                      </span>
                                      {member.isOwner && (
                                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EADBC8] text-[#6E3E14] dark:bg-[#2F251B] dark:text-[#E2B574]">
                                          Pemilik
                                        </span>
                                      )}
                                    </div>
                                    {canRemove && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveMember(group, member)}
                                        className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-[#9B2226] dark:text-[#F5A8AB] hover:bg-[#FDF2F2] dark:hover:bg-[#2D1719] inline-flex items-center gap-1 cursor-pointer transition-colors duration-100 shrink-0"
                                      >
                                        {isSelf ? (
                                          <>
                                            <LogOut className="w-3.5 h-3.5" />
                                            <span>Keluar</span>
                                          </>
                                        ) : (
                                          <>
                                            <UserMinus className="w-3.5 h-3.5" />
                                            <span>Keluarkan</span>
                                          </>
                                        )}
                                      </button>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
