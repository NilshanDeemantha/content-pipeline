import { styled } from '@mui/material/styles';
import { app, type AvatarKey } from '@/theme';

const own = (...names: string[]) => ({ shouldForwardProp: (p: PropertyKey) => !names.includes(String(p)) });

export const Circle = styled('span', own('size', 'tone'))<{ size: number; tone: AvatarKey | null }>(
  ({ theme, size, tone }) => ({
    width: size,
    height: size,
    borderRadius: '50%',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: size <= 20 ? 10 : 11,
    fontWeight: 700,
    flex: 'none',
    ...(tone
      ? { background: app(theme).avatars[tone].bg, color: app(theme).avatars[tone].text }
      : { border: '1px dashed currentColor', opacity: 0.5 }),
  }),
);
