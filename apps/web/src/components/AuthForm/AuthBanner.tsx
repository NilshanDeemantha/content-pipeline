'use client';
import { Alert, AlertIcon, AlertTitle } from './styles';

export type Banner = { tone: 'err' | 'warn'; title: string; text: string };

/** Error / warning box at the top of the sign-in and set-password forms. */
export function AuthBanner({ banner }: { banner: Banner }) {
  return (
    <Alert tone={banner.tone} role="alert">
      <AlertIcon size={16} />
      <div>
        <AlertTitle>{banner.title}</AlertTitle>
        {banner.text}
      </div>
    </Alert>
  );
}
