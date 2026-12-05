'use client';
import { createTheme } from '@mui/material/styles';

// Tokens from docs/design/Main.dc.html (:root and .app.dark).
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#4F46E5', dark: '#4338CA' },
        background: { default: '#F8FAFC', paper: '#FFFFFF' },
        text: { primary: '#0F172A', secondary: '#64748B' },
        divider: '#E2E8F0',
        error: { main: '#BE123C' },
      },
    },
    dark: {
      palette: {
        primary: { main: '#6366F1', dark: '#4F46E5' },
        background: { default: '#0B0E14', paper: '#141924' },
        text: { primary: '#E6E9EF', secondary: '#8C96A7' },
        divider: '#252C3A',
        error: { main: '#FDA4AF' },
      },
    },
  },
  shape: { borderRadius: 8 },
  typography: { fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif', fontSize: 14 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 44, textTransform: 'none', fontWeight: 600 } },
    },
    MuiOutlinedInput: { styleOverrides: { root: { minHeight: 44 } } },
    MuiCssBaseline: {
      styleOverrides: { ':focus-visible': { outline: '2px solid #4F46E5', outlineOffset: 2 } },
    },
  },
});
