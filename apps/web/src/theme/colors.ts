// The ONLY file in apps/web/src allowed to contain colour values (enforced by ESLint).
// Values come from docs/design/Main.dc.html (:root and .app.dark). Both modes have exactly the same keys.

const light = {
  primary: '#4F46E5',
  primaryHover: '#4338CA',
  primaryText: '#4338CA',
  onPrimary: '#FFFFFF',
  focus: '#4F46E5',

  bg: '#F8FAFC',
  surface: '#FFFFFF',
  subtle: '#F8FAFC',
  column: '#F1F5F9',
  stripe: '#E8EDF3',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  text: '#0F172A',
  text2: '#334155',
  text3: '#475569',
  muted: '#64748B',

  danger: {
    bg: '#FFF1F2',
    border: '#FDA4AF',
    text: '#BE123C',
    strong: '#9F1239',
    accent: '#F43F5E',
    solid: '#BE123C',
    solidHover: '#9F1239',
  },
  warning: { bg: 'rgba(245,158,11,.12)', border: '#FCD34D', text: '#92400E' },
  success: { text: '#047857' },
  live: { dot: '#10B981', text: '#047857', off: '#94A3B8' },
  shadow: { card: '0 6px 16px rgba(15,23,42,.08)', raised: '0 1px 2px rgba(15,23,42,.12)' },

  status: {
    draft: { dot: '#94A3B8', bg: '#F1F5F9', text: '#334155', border: '#CBD5E1' },
    in_review: { dot: '#F59E0B', bg: '#FFFBEB', text: '#B45309', border: '#FCD34D' },
    partially_approved: { dot: '#14B8A6', bg: '#F0FDFA', text: '#0F766E', border: '#5EEAD4' },
    changes_requested: { dot: '#F43F5E', bg: '#FFF1F2', text: '#BE123C', border: '#FDA4AF' },
    approved: { dot: '#10B981', bg: '#ECFDF5', text: '#047857', border: '#6EE7B7' },
    published: { dot: '#6366F1', bg: '#EEF2FF', text: '#4338CA', border: '#A5B4FC' },
    deleted: { dot: '#CBD5E1', bg: '#F1F5F9', text: '#64748B', border: '#CBD5E1' },
  },

  avatars: {
    a0: { bg: '#E0E7FF', text: '#3730A3' },
    a1: { bg: '#FCE7F3', text: '#9D174D' },
    a2: { bg: '#E0F2FE', text: '#075985' },
    a3: { bg: '#FEF3C7', text: '#92400E' },
    a4: { bg: '#D1FAE5', text: '#065F46' },
  },

  // Sign-in / set-password side panel (the same in both modes).
  brand: {
    panel: '#312E81',
    panelText: '#E0E7FF',
    panelTextStrong: '#FFFFFF',
    panelTextMuted: '#C7D2FE',
    panelTextFaint: '#A5B4FC',
    panelCard: 'rgba(255,255,255,.07)',
    panelCardBorder: 'rgba(255,255,255,.12)',
    logoBg: '#FFFFFF',
    logoText: '#4F46E5',
    step: {
      creator: '#94A3B8',
      reviewer: '#F59E0B',
      lead: '#6366F1',
      done: '#10B981',
      current: '#A5B4FC',
      next: '#64748B',
    },
  },
};

export type ColorTokens = typeof light;
export type ColorMode = 'light' | 'dark';
export type AvatarKey = keyof ColorTokens['avatars'];
export type StepTone = keyof ColorTokens['brand']['step'];

const dark: ColorTokens = {
  primary: '#6366F1',
  primaryHover: '#4F46E5',
  primaryText: '#A5B4FC',
  onPrimary: '#FFFFFF',
  focus: '#818CF8',

  bg: '#0B0E14',
  surface: '#141924',
  subtle: '#1A2030',
  column: '#10151F',
  stripe: '#1A2030',
  border: '#252C3A',
  borderStrong: '#363F52',

  text: '#E6E9EF',
  text2: '#C5CCD8',
  text3: '#A3ACBA',
  muted: '#8C96A7',

  danger: {
    bg: 'rgba(244,63,94,.12)',
    border: 'rgba(251,113,133,.45)',
    text: '#FDA4AF',
    strong: '#FECDD3',
    accent: '#F43F5E',
    solid: '#E11D48',
    solidHover: '#BE123C',
  },
  warning: { bg: 'rgba(245,158,11,.12)', border: 'rgba(245,158,11,.4)', text: '#FCD34D' },
  success: { text: '#6EE7B7' },
  live: { dot: '#10B981', text: '#6EE7B7', off: '#94A3B8' },
  shadow: { card: '0 6px 16px rgba(0,0,0,.35)', raised: '0 1px 2px rgba(0,0,0,.4)' },

  status: {
    draft: { dot: '#94A3B8', bg: '#10151F', text: '#C5CCD8', border: '#363F52' },
    in_review: {
      dot: '#F59E0B',
      bg: 'rgba(245,158,11,.12)',
      text: '#FCD34D',
      border: 'rgba(245,158,11,.4)',
    },
    partially_approved: {
      dot: '#14B8A6',
      bg: 'rgba(20,184,166,.12)',
      text: '#5EEAD4',
      border: 'rgba(45,212,191,.4)',
    },
    changes_requested: {
      dot: '#F43F5E',
      bg: 'rgba(244,63,94,.12)',
      text: '#FDA4AF',
      border: 'rgba(251,113,133,.45)',
    },
    approved: {
      dot: '#10B981',
      bg: 'rgba(16,185,129,.12)',
      text: '#6EE7B7',
      border: 'rgba(16,185,129,.4)',
    },
    published: {
      dot: '#6366F1',
      bg: 'rgba(99,102,241,.18)',
      text: '#C7D2FE',
      border: 'rgba(129,140,248,.5)',
    },
    deleted: { dot: '#475569', bg: '#10151F', text: '#8C96A7', border: '#363F52' },
  },

  avatars: {
    a0: { bg: 'rgba(99,102,241,.22)', text: '#C7D2FE' },
    a1: { bg: 'rgba(236,72,153,.2)', text: '#F9A8D4' },
    a2: { bg: 'rgba(14,165,233,.2)', text: '#7DD3FC' },
    a3: { bg: 'rgba(245,158,11,.2)', text: '#FCD34D' },
    a4: { bg: 'rgba(16,185,129,.2)', text: '#6EE7B7' },
  },

  brand: light.brand,
};

export const colors: Record<ColorMode, ColorTokens> = { light, dark };

const AVATAR_KEYS = Object.keys(light.avatars) as AvatarKey[];
/** Stable avatar colour for a name, so the same person always gets the same colour. */
export const avatarKey = (name: string): AvatarKey =>
  AVATAR_KEYS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_KEYS.length]!;
