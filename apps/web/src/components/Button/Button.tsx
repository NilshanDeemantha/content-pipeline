'use client';
import type { ComponentProps } from 'react';
import { LinkRoot, Root, type ButtonStyleProps } from './styles';

export type ButtonProps = ButtonStyleProps & ComponentProps<'button'>;
export type ButtonLinkProps = ButtonStyleProps & ComponentProps<typeof LinkRoot>;

/**
 * The one button for the app. Shared look lives here; pick a `variant` / `size`, and add
 * placement-only styles with `styled(Button)(...)` in the caller's styles.ts.
 */
export function Button({ type = 'button', ...props }: ButtonProps) {
  return <Root type={type} {...props} />;
}

/** A next/link that looks like a Button. */
export function ButtonLink(props: ButtonLinkProps) {
  return <LinkRoot {...props} />;
}
