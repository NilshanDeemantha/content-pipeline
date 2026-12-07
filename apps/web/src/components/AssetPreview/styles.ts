import { styled, type Theme } from '@mui/material/styles';
import { app } from '@/theme';

const frame = (theme: Theme) => ({
  display: 'block',
  width: '100%',
  borderRadius: 8,
  background: app(theme).column,
  border: `1px solid ${app(theme).border}`,
});

/** Full preview in a 16:9 frame; `contain` so reviewers see the whole asset, never a crop. */
const full = ({ theme }: { theme: Theme }) => ({
  ...frame(theme),
  aspectRatio: '16 / 9',
  objectFit: 'contain' as const,
});
/** Small cover on board cards. */
const thumb = ({ theme }: { theme: Theme }) => ({
  ...frame(theme),
  height: 120,
  objectFit: 'cover' as const,
  // Creatives usually start their text on the left; crop from the right, not both sides.
  objectPosition: 'left center',
});

export const Img = styled('img')(full);
export const Video = styled('video')(full);
export const ThumbImg = styled('img')(thumb);
export const ThumbVideo = styled('video')(thumb);

export const ImageLink = styled('a')({ display: 'block' });

/** A file that cannot be previewed (a document link, or one that did not load). */
export const FileTile = styled('a')(({ theme }) => ({
  ...frame(theme),
  aspectRatio: '16 / 9',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  padding: 12,
  boxSizing: 'border-box',
  color: app(theme).muted,
  fontSize: 12,
  textDecoration: 'none',
  overflowWrap: 'anywhere',
  textAlign: 'center',
  '&:hover': { color: app(theme).text },
}));
