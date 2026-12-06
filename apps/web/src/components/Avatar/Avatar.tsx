'use client';
import { avatarKey } from '@/theme';
import { Circle } from './styles';

export function Avatar({
  name,
  size = 22,
  title,
}: {
  name: string | null;
  size?: number;
  title?: string;
}) {
  if (!name) {
    return (
      <Circle size={size} tone={null} role="img" aria-label="Unassigned" title="Unassigned">
        ?
      </Circle>
    );
  }
  return (
    <Circle
      size={size}
      tone={avatarKey(name)}
      role="img"
      aria-label={title ?? name}
      title={title ?? name}
    >
      {name[0]!.toUpperCase()}
    </Circle>
  );
}
