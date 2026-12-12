import React from 'react';
import {
  Globe,
  HardDrive,
  FileText,
  FileSpreadsheet,
  Presentation,
  PlayCircle,
  Code2,
  PenTool,
  BookOpen,
  MessageSquare,
  Video,
  Palette,
  Mail,
  FolderKanban,
} from 'lucide-react';
import { parseUrlSafe } from './urlValidation';

export { parseUrlSafe };

export function parseSharedUsers(raw) {
  if (!raw) return [];
  const list = String(raw)
    .split(',')
    .map((s) => s.trim().toLowerCase().replace(/^@+/, ''))
    .filter(Boolean);
  return Array.from(new Set(list));
}

const DOMAIN_TONES = {
  amber:
    'bg-[#F5EAD9] text-[#A8651E] border-[#E4CEAE] dark:bg-[#2B2318] dark:text-[#E2B574] dark:border-[#4A3A24]',
  blue:
    'bg-[#E7EFF7] text-[#345C84] border-[#C8D9EA] dark:bg-[#1A2532] dark:text-[#7AA7D4] dark:border-[#2E435A]',
  sage:
    'bg-[#E5F2EB] text-[#256947] border-[#C1DFCF] dark:bg-[#162920] dark:text-[#64BC8F] dark:border-[#274B39]',
  terracotta:
    'bg-[#F6E8E2] text-[#A44E32] border-[#E5C6BA] dark:bg-[#2D1E19] dark:text-[#E0917B] dark:border-[#52342B]',
  plum:
    'bg-[#ECEAF5] text-[#584B82] border-[#D3CEE6] dark:bg-[#221F30] dark:text-[#A69AD4] dark:border-[#3C3654]',
};

/**
 * Privacy-safe built-in domain icon mapper (zero external network requests).
 */
export function getDomainMeta(rawUrl) {
  const parsed = parseUrlSafe(rawUrl);
  if (!parsed) {
    return { Icon: Globe, label: 'Tautan Web', hostname: '', toneClass: DOMAIN_TONES.blue };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const path = parsed.pathname.toLowerCase();

  if (host === 'drive.google.com') {
    return { Icon: HardDrive, label: 'Google Drive', hostname: host, toneClass: DOMAIN_TONES.amber };
  }
  if (host === 'docs.google.com') {
    if (path.startsWith('/spreadsheets')) {
      return { Icon: FileSpreadsheet, label: 'Google Sheets', hostname: host, toneClass: DOMAIN_TONES.sage };
    }
    if (path.startsWith('/presentation')) {
      return { Icon: Presentation, label: 'Google Slides', hostname: host, toneClass: DOMAIN_TONES.terracotta };
    }
    return { Icon: FileText, label: 'Google Docs', hostname: host, toneClass: DOMAIN_TONES.blue };
  }
  if (host === 'sheets.google.com') {
    return { Icon: FileSpreadsheet, label: 'Google Sheets', hostname: host, toneClass: DOMAIN_TONES.sage };
  }
  if (host === 'slides.google.com') {
    return { Icon: Presentation, label: 'Google Slides', hostname: host, toneClass: DOMAIN_TONES.terracotta };
  }
  if (host === 'meet.google.com' || host.endsWith('.zoom.us') || host === 'zoom.us') {
    return {
      Icon: Video,
      label: host.includes('zoom') ? 'Zoom' : 'Google Meet',
      hostname: host,
      toneClass: DOMAIN_TONES.terracotta,
    };
  }
  if (host === 'mail.google.com' || host.includes('outlook.live.com') || host.includes('outlook.office.com')) {
    return { Icon: Mail, label: 'Email', hostname: host, toneClass: DOMAIN_TONES.plum };
  }
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'm.youtube.com' || host === 'vimeo.com') {
    return {
      Icon: PlayCircle,
      label: host.includes('vimeo') ? 'Vimeo' : 'YouTube',
      hostname: host,
      toneClass: DOMAIN_TONES.terracotta,
    };
  }
  if (host === 'github.com' || host === 'gitlab.com' || host === 'bitbucket.org' || host === 'gist.github.com') {
    return {
      Icon: Code2,
      label: host.includes('gitlab') ? 'GitLab' : 'GitHub',
      hostname: host,
      toneClass: DOMAIN_TONES.blue,
    };
  }
  if (host === 'figma.com') {
    return { Icon: PenTool, label: 'Figma', hostname: host, toneClass: DOMAIN_TONES.terracotta };
  }
  if (host === 'canva.com') {
    return { Icon: Palette, label: 'Canva', hostname: host, toneClass: DOMAIN_TONES.terracotta };
  }
  if (host === 'notion.so' || host.endsWith('.notion.site') || host === 'medium.com' || host === 'wikipedia.org' || host.endsWith('.wikipedia.org')) {
    return {
      Icon: BookOpen,
      label: host.includes('notion') ? 'Notion' : 'Artikel',
      hostname: host,
      toneClass: DOMAIN_TONES.plum,
    };
  }
  if (host === 'trello.com' || host === 'linear.app' || host.endsWith('.atlassian.net')) {
    return { Icon: FolderKanban, label: 'Proyek', hostname: host, toneClass: DOMAIN_TONES.plum };
  }
  if (
    host === 'slack.com' ||
    host.endsWith('.slack.com') ||
    host === 'discord.com' ||
    host === 'discord.gg' ||
    host === 'wa.me' ||
    host === 'web.whatsapp.com' ||
    host === 't.me'
  ) {
    return { Icon: MessageSquare, label: 'Pesan', hostname: host, toneClass: DOMAIN_TONES.sage };
  }

  return { Icon: Globe, label: host, hostname: host, toneClass: DOMAIN_TONES.blue };
}

/**
 * Check if pasted clipboard text is a standalone HTTP(S) URL.
 */
export function extractStandaloneUrl(text) {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  const parsed = parseUrlSafe(trimmed);
  if (!parsed || !parsed.hostname || !parsed.hostname.includes('.')) return null;
  return parsed.href;
}

/**
 * Extract first HTTP(S) URL inside free-form note text (for 1-click QuickLink -> Vault promotion).
 */
export function extractFirstUrlInText(text) {
  if (!text || typeof text !== 'string') return null;
  const match = text.match(/https?:\/\/[^\s<>()]+/i);
  if (!match) return null;
  const cleaned = match[0].replace(/[.,;:!?)]+$/, '');
  const parsed = parseUrlSafe(cleaned);
  return parsed ? parsed.href : null;
}

/**
 * Derive a sensible default title from a URL.
 */
export function suggestTitleFromUrl(rawUrl) {
  const parsed = parseUrlSafe(rawUrl);
  if (!parsed) return '';

  const meta = getDomainMeta(rawUrl);
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const segments = parsed.pathname.split('/').filter(Boolean);

  if (host === 'github.com' && segments.length >= 2) {
    return `GitHub - ${segments[0]}/${segments[1]}`;
  }
  if (meta.label !== host && meta.label !== 'Tautan Web') {
    return meta.label;
  }

  const baseName = host.split('.')[0] || host;
  return baseName.charAt(0).toUpperCase() + baseName.slice(1);
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function HighlightText({ text, query }) {
  if (!text) return null;
  const q = String(query || '').trim();
  if (!q) return text;

  const regex = new RegExp(`(${escapeRegExp(q)})`, 'gi');
  const parts = String(text).split(regex);
  if (parts.length === 1) return text;

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="bg-[#E2B574]/45 dark:bg-[#E2B574]/30 text-inherit rounded-sm px-0.5"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}
