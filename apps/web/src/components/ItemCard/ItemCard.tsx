'use client';
import { Check } from 'lucide-react';
import type { ItemDto } from '@upview/shared';
import { AssetPreview } from '@/components/AssetPreview';
import { Avatar } from '@/components/Avatar';
import { FaintMono, IdChip } from '@/components/Code';
import { relativeTime } from '@/lib/format';
import { Approvals, Author, Card, Chips, Description, Footer, Meta, Open, Title } from './styles';

export function ItemCard({ item, onOpen }: { item: ItemDto; onOpen: (id: number) => void }) {
  return (
    <Card>
      <AssetPreview url={item.assetUrl} thumb />
      <Chips>
        <IdChip>{item.code}</IdChip>
        <IdChip>v{item.revision}</IdChip>
      </Chips>
      <Title>
        <Open variant="unstyled" onClick={() => onOpen(item.id)}>
          {item.title}
        </Open>
      </Title>
      <Description>{item.description}</Description>
      <Footer>
        <Avatar name={item.author.name} />
        <Author>{item.author.name}</Author>
        <FaintMono>{relativeTime(item.updatedAt)}</FaintMono>
        <Meta>
          {item.approvals > 0 && (
            <Approvals aria-label={`${item.approvals} approvals`}>
              <Check size={14} />
              {item.approvals}
            </Approvals>
          )}
          <Avatar
            name={item.reviewer?.name ?? null}
            size={20}
            title={
              item.reviewer ? `Assigned reviewer: ${item.reviewer.name}` : 'No reviewer assigned'
            }
          />
        </Meta>
      </Footer>
    </Card>
  );
}
