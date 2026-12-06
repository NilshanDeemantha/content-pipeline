import { styled } from '@mui/material/styles';

export const Scroller = styled('div')({ overflowX: 'auto', paddingBottom: 6 });

/** `columns` is the CSS grid-template-columns value (collapsed columns are 48px wide). */
export const Grid = styled('div', { shouldForwardProp: (p) => p !== 'columns' })<{
  columns: string;
}>(({ columns }) => ({
  display: 'grid',
  gap: 12,
  alignItems: 'start',
  gridTemplateColumns: columns,
}));
