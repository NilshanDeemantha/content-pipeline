'use client';
import type { Status } from '@upview/shared';
import { STATUS_LABEL } from '@/lib/board-logic';
import { Pill, StatusDot } from './styles';

export function StatusPill({ status, dot = true }: { status: Status; dot?: boolean }) {
  return (
    <Pill status={status}>
      {dot && <StatusDot status={status} />}
      {STATUS_LABEL[status]}
    </Pill>
  );
}
