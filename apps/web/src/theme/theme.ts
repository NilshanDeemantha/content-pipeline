'use client';
import { createTheme, type Theme } from '@mui/material/styles';
import { colors, type ColorTokens } from './colors';

const scheme = (c: ColorTokens) => ({
  palette: {
    primary: { main: c.primary, dark: c.primaryHover, contrastText: c.onPrimary },
    background: { default: c.bg, paper: c.surface },
    text: { primary: c.text, secondary: c.muted },
    divider: c.border,
    error: { main: c.danger.text },
    app: c,
  },
});

// CSS variables + class-based schemes: switching mode swaps the variables, so every styled() rule
// that reads app(theme) follows without re-rendering.
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: { light: scheme(colors.light), dark: scheme(colors.dark) },
  shape: { borderRadius: 8 },
  typography: { fontFamily: "'Inter Variable', Inter, system-ui, sans-serif", fontSize: 14 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 44, textTransform: 'none', fontWeight: 600 } },
    },
    MuiOutlinedInput: { styleOverrides: { root: { minHeight: 44 } } },
    MuiCssBaseline: {
      styleOverrides: (t: Theme) => ({
        ':focus-visible': { outline: `2px solid ${app(t).focus}`, outlineOffset: 2 },
        // Toasts sit top-right, below the app header (notistack's container class).
        '.notistack-SnackbarContainer': { marginTop: 56 },
      }),
    },
  },
});

/** The colour tokens for styled() rules: CSS-variable references that follow light/dark mode. */
export const app = (t: Theme): ColorTokens => (t.vars ?? t).palette.app;
