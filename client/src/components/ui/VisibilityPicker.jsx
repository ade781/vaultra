import React from 'react';
import { Globe, Lock, Users } from 'lucide-react';

/**
 * Unified single-select visibility control shared by ItemModal, QuickLinksCaptureBar,
 * QuickLinkRow edit, and FilesPage upload/edit.
 * Values:
 *  - 'public'
 *  - 'private'
 *  - 'group:<id>'
 */
export function encodeVisibility({ isPrivate, groupId }) {
  if (groupId) return `group:${groupId}`;
  return isPrivate ? 'private' : 'public';
}

export function decodeVisibility(value) {
  const str = String(value || 'public');
  if (str.startsWith('group:')) {
    const id = Number(str.slice(6));
    if (Number.isInteger(id) && id > 0) {
      return { isPrivate: false, groupId: id };
    }
  }
  if (str === 'private') return { isPrivate: true, groupId: null };
  return { isPrivate: false, groupId: null };
}

export default function VisibilityPicker({
  id = undefined,
  value = 'public',
  onChange,
  groups = [],
  currentGroupId = null,
  disabled = false,
  compact = false,
  ariaLabel = 'Pilih visibilitas',
  className = '',
}) {
  const selectableGroups = groups.filter(
    (g) => g.canCreate || g.isOwner || g.id === currentGroupId
  );

  const Icon = value.startsWith('group:')
    ? Users
    : value === 'private'
      ? Lock
      : Globe;

  const toneClass = value.startsWith('group:')
    ? 'bg-[#E7EFF7] border-[#B6CBE0] text-[#284D72] dark:bg-[#192431] dark:border-[#2F4763] dark:text-[#8FB7DF]'
    : value === 'private'
      ? 'bg-[#FDF0EC] border-[#E4B5A7] text-[#9A422B] dark:bg-[#2C1B17] dark:border-[#5D352A] dark:text-[#E59A84]'
      : 'bg-[#E5F2EB] border-[#BEDDCB] text-[#1F5E3F] dark:bg-[#152B21] dark:border-[#27523D] dark:text-[#6CC496]';

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <Icon
        aria-hidden="true"
        className={`w-3.5 h-3.5 absolute left-2.5 pointer-events-none shrink-0 ${
          value.startsWith('group:')
            ? 'text-[#345C84] dark:text-[#7AA7D4]'
            : value === 'private'
              ? 'text-[#9A422B] dark:text-[#E59A84]'
              : 'text-[#1F5E3F] dark:text-[#6CC496]'
        }`}
      />
      <select
        id={id}
        value={value}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(e) => onChange?.(e.target.value)}
        className={`appearance-none rounded-xl border font-semibold transition-colors duration-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] pl-8 pr-7 ${
          compact ? 'min-h-[44px] py-2 text-xs' : 'min-h-[44px] py-2.5 text-xs sm:text-sm w-full'
        } ${toneClass}`}
      >
        <option value="public" className="bg-[#FFFDF9] text-[#1E1713] dark:bg-[#201B18] dark:text-[#F4F1EC]">
          Publik
        </option>
        <option value="private" className="bg-[#FFFDF9] text-[#1E1713] dark:bg-[#201B18] dark:text-[#F4F1EC]">
          Privat
        </option>
        {selectableGroups.length > 0 && (
          <optgroup
            label="Grup Saya"
            className="bg-[#FFFDF9] text-[#5B4D42] dark:bg-[#201B18] dark:text-[#C4B9AE]"
          >
            {selectableGroups.map((g) => (
              <option
                key={g.id}
                value={`group:${g.id}`}
                className="bg-[#FFFDF9] text-[#1E1713] dark:bg-[#201B18] dark:text-[#F4F1EC]"
              >
                Grup: {g.name}
              </option>
            ))}
          </optgroup>
        )}
      </select>
      <span
        aria-hidden="true"
        className="absolute right-2.5 pointer-events-none text-[10px] opacity-75"
      >
        ▾
      </span>
    </div>
  );
}
