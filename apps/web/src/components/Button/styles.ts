import Link from 'next/link';
import { styled, type CSSObject, type Theme } from '@mui/material/styles';
import { app } from '@/theme';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'danger'
  | 'dangerOutline'
  | 'warning'
  | 'ghost'
  | 'text'
  | 'link'
  | 'dashed'
  | 'segment'
  | 'pill'
  | 'unstyled';
export type ButtonSize = 'sm' | 'md';

export type ButtonStyleProps = {
  /** Look of the button. Default 'secondary'. */
  variant?: ButtonVariant;
  /** 'md' is 44px tall (touch target), 'sm' is 32px. Default 'md'. */
  size?: ButtonSize;
  /** On state for toggle buttons ('segment' and 'pill'). */
  selected?: boolean;
  /** Square button that holds only an icon (give it an aria-label). */
  iconOnly?: boolean;
};

const STYLE_PROPS: PropertyKey[] = ['variant', 'size', 'selected', 'iconOnly'];
const forward = { shouldForwardProp: (p: PropertyKey) => !STYLE_PROPS.includes(p) };

const HEIGHT: Record<ButtonSize, number> = { md: 44, sm: 32 };

const variantStyles = (theme: Theme, selected: boolean): Record<ButtonVariant, CSSObject> => {
  const c = app(theme);
  return {
    primary: {
      background: c.primary,
      borderColor: c.primary,
      color: c.onPrimary,
      '&:hover:not(:disabled)': { background: c.primaryHover, borderColor: c.primaryHover },
    },
    secondary: {
      background: c.surface,
      borderColor: c.border,
      color: c.text,
      '&:hover:not(:disabled)': { background: c.subtle, borderColor: c.borderStrong },
    },
    danger: {
      background: c.danger.solid,
      borderColor: c.danger.solid,
      color: c.onPrimary,
      '&:hover:not(:disabled)': {
        background: c.danger.solidHover,
        borderColor: c.danger.solidHover,
      },
    },
    dangerOutline: {
      background: c.surface,
      borderColor: c.danger.border,
      color: c.danger.text,
      '&:hover:not(:disabled)': { background: c.danger.bg },
    },
    warning: {
      background: c.warning.bg,
      borderColor: c.warning.border,
      color: c.warning.text,
      '&:hover:not(:disabled)': { borderColor: c.warning.text },
    },
    ghost: {
      background: 'transparent',
      color: c.muted,
      '&:hover:not(:disabled)': { background: c.subtle, color: c.text },
    },
    // For buttons on coloured surfaces (toasts): take the surrounding text colour.
    text: {
      background: 'transparent',
      color: 'inherit',
      '&:hover:not(:disabled)': { textDecoration: 'underline' },
    },
    link: {
      background: 'transparent',
      border: 0,
      padding: 0,
      minHeight: 24,
      color: c.primaryText,
      textDecoration: 'underline',
    },
    dashed: {
      background: 'transparent',
      borderStyle: 'dashed',
      borderColor: c.borderStrong,
      color: c.primaryText,
      fontSize: 13,
      '&:hover:not(:disabled)': { background: c.surface },
    },
    segment: {
      minHeight: 38,
      border: 0,
      fontSize: 13,
      fontWeight: selected ? 600 : 500,
      color: selected ? c.text : c.text3,
      background: selected ? c.surface : 'transparent',
      boxShadow: selected ? c.shadow.raised : 'none',
      '&:hover:not(:disabled)': { color: c.text },
    },
    pill: {
      borderRadius: 999,
      fontSize: 13,
      fontWeight: 500,
      whiteSpace: 'nowrap',
      borderColor: selected ? c.text : c.border,
      background: selected ? c.text : c.surface,
      color: selected ? c.surface : c.text2,
      '&:hover:not(:disabled)': selected
        ? {}
        : { borderColor: c.borderStrong, background: c.subtle },
    },
    unstyled: {},
  };
};

const buttonStyles = ({
  theme,
  variant = 'secondary',
  size = 'md',
  selected = false,
  iconOnly = false,
}: ButtonStyleProps & { theme: Theme }): CSSObject => {
  const focus = { outline: `2px solid ${app(theme).focus}`, outlineOffset: 2 };
  // A bare clickable element: the caller's styled(Button) supplies the look.
  if (variant === 'unstyled')
    return { all: 'unset', boxSizing: 'border-box', cursor: 'pointer', '&:focus-visible': focus };
  const h = HEIGHT[size];
  return {
    boxSizing: 'border-box',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: h,
    minWidth: iconOnly ? h : undefined,
    padding: iconOnly ? 0 : size === 'md' ? '0 14px' : '0 10px',
    fontSize: size === 'sm' ? 13 : undefined,
    border: '1px solid transparent',
    borderRadius: 8,
    font: 'inherit',
    fontWeight: 600,
    lineHeight: 1.2,
    textDecoration: 'none',
    cursor: 'pointer',
    '&:focus-visible': focus,
    '&:disabled': { opacity: 0.6, cursor: 'default' },
    ...variantStyles(theme, selected)[variant],
  };
};

export const Root = styled('button', forward)<ButtonStyleProps>(buttonStyles);
export const LinkRoot = styled(Link, forward)<ButtonStyleProps>(buttonStyles);
