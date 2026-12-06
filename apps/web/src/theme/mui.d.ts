import type { ColorTokens } from './colors';

declare module '@mui/material/styles' {
  interface Palette {
    app: ColorTokens;
  }
  interface PaletteOptions {
    app?: ColorTokens;
  }
}
