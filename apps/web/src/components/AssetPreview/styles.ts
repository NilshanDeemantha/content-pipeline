import { styled } from '@mui/material/styles';
import { app } from '@/theme';

const media =
  (thumb: boolean) =>
  ({ theme }: { theme: Parameters<typeof app>[0] }) => ({
    display: 'block',
    width: '100%',
    height: thumb ? 120 : 'auto',
    maxHeight: thumb ? 120 : 320,
    objectFit: thumb ? ('cover' as const) : ('contain' as const),
    borderRadius: 8,
    background: app(theme).column,
    border: `1px solid ${app(theme).border}`,
  });

export const Img = styled('img')(media(false));
export const Video = styled('video')(media(false));
export const ThumbImg = styled('img')(media(true));
export const ThumbVideo = styled('video')(media(true));
