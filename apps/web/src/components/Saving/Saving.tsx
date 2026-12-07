'use client';
import { Dot, Root } from './styles';

/** Pulsing "Saving…" shown while a change to the item is on its way to the server. */
export function Saving({ className }: { className?: string }) {
  return (
    <Root role="status" className={className}>
      <Dot aria-hidden="true" />
      Saving…
    </Root>
  );
}
