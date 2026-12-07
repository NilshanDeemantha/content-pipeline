'use client';
import { ErrorPage } from '@/components/ErrorPage';

/** Catches render errors in any page, so one bad value cannot blank the whole app. */
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <ErrorPage kind={500} onRetry={reset} />;
}
