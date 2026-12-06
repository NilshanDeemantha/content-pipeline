'use client';
import type { Status } from '@upview/shared';
import { STATUS_LABEL } from '@/lib/board-logic';
import { Pill, StatusDot } from './styles';

export function StatusPill({ status }: { status: Status }) {
  return (
    <Pill status={status}>
      <StatusDot status={status} />
      {STATUS_LABEL[status]}
    </Pill>
  );
}
