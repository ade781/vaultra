import React from 'react';
import { Share2, X } from 'lucide-react';

export const MAX_SHARED_USERS = 10;

export default function SharedUsersPicker({
  sharedUsers,
  onChangeSharedUsers,
  usersList,
  currentUser,
  selectClassName,
}) {
  const currentUsernameLower = currentUser?.username?.toLowerCase() || '';
  const availableUsers = usersList.filter((u) => {
    const lower = u.username?.toLowerCase();
    if (!lower || lower === currentUsernameLower) return false;
    return !sharedUsers.includes(lower);
  });
  const isLimitReached = sharedUsers.length >= MAX_SHARED_USERS;

  return (
    <div className="p-3.5 rounded-2xl bg-[#F3ECE2]/90 dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25] space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="item-shared-with"
          className="flex items-center gap-1.5 text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE]"
        >
          <Share2 className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574]" />
          <span>Bagikan Akses Privat ke Pengguna Tertentu:</span>
        </label>
        <span className="text-[11px] font-mono font-semibold text-[#746457] dark:text-[#968B81]">
          {sharedUsers.length}/{MAX_SHARED_USERS}
        </span>
      </div>

      {sharedUsers.length > 0 && (
        <div
          className="flex flex-wrap gap-1.5"
          role="list"
          aria-label="Daftar pengguna yang dibagikan"
        >
          {sharedUsers.map((uname) => {
            const matchedUser = usersList.find((u) => u.username?.toLowerCase() === uname);
            return (
              <span
                key={uname}
                role="listitem"
                className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-[#FFFDF9] dark:bg-[#201B18] border border-[#C5B6A2] dark:border-[#463B33] text-xs font-medium text-[#1E1713] dark:text-[#F4F1EC]"
              >
                <span className="font-mono text-[#9B5B22] dark:text-[#E2B574]">@{uname}</span>
                {matchedUser?.name && (
                  <span className="text-[11px] text-[#746457] dark:text-[#968B81] hidden sm:inline">
                    ({matchedUser.name})
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onChangeSharedUsers((prev) => prev.filter((item) => item !== uname))
                  }
                  aria-label={`Hapus @${uname} dari daftar berbagi`}
                  className="min-w-[28px] min-h-[28px] rounded-full flex items-center justify-center text-[#746457] hover:text-[#9B2226] hover:bg-[#FDF2F2] dark:text-[#968B81] dark:hover:text-[#F5A8AB] dark:hover:bg-[#2D1719] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      <select
        id="item-shared-with"
        value=""
        disabled={isLimitReached || availableUsers.length === 0}
        onChange={(e) => {
          const picked = e.target.value.trim().toLowerCase().replace(/^@+/, '');
          if (!picked || sharedUsers.length >= MAX_SHARED_USERS) return;
          onChangeSharedUsers((prev) => (prev.includes(picked) ? prev : [...prev, picked]));
        }}
        className={`${selectClassName} text-xs sm:text-sm font-medium cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed`}
      >
        <option value="">
          {isLimitReached
            ? 'Maksimal 10 pengguna tercapai'
            : availableUsers.length === 0
            ? 'Tidak ada pengguna lain untuk ditambahkan'
            : 'Tambah pengguna untuk dibagikan...'}
        </option>
        {availableUsers.map((u) => (
          <option key={u.id} value={u.username}>
            {u.name ? `${u.name} (@${u.username})` : `@${u.username}`}
          </option>
        ))}
      </select>

      {sharedUsers.length === 0 && (
        <p className="text-[11px] text-[#746457] dark:text-[#968B81]">
          Kosongkan jika tautan privat ini hanya untuk Anda sendiri.
        </p>
      )}
    </div>
  );
}
