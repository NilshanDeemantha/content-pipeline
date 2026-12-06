import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/dist/**',
      '**/coverage/**',
      'docs/**',
      '.superpowers/**',
      '**/*.d.ts',
      '**/migrations/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Web styling rules (docs/PLAN.md Topic 9): colours live only in src/theme/colors.ts, and styles
    // live in each component's styles.ts, never inline.
    files: ['apps/web/src/**/*.{ts,tsx}'],
    ignores: ['apps/web/src/theme/colors.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: String.raw`Literal[value=/(^|[^\w&])#((?=[0-9]*[a-fA-F])[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|(rgba?|hsla?)\(/]`,
          message: 'Use a colour from app(theme) (src/theme/colors.ts), not a colour value.',
        },
        {
          selector: String.raw`TemplateElement[value.raw=/(^|[^\w&])#((?=[0-9]*[a-fA-F])[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|(rgba?|hsla?)\(/]`,
          message: 'Use a colour from app(theme) (src/theme/colors.ts), not a colour value.',
        },
        {
          selector: 'JSXAttribute[name.name=/^(style|sx)$/]',
          message: "Put styles in the component's styles.ts as a styled() component.",
        },
      ],
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
);
