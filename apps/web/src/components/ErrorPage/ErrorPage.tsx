'use client';
import { ButtonLink } from '@/components/Button';
import { Code, Main, Text, Title } from './styles';

const COPY = {
  404: {
    title: 'We can’t find that page',
    text: 'It may have moved, or it may not exist. Campaigns that are not yours to see also look like this.',
  },
  403: { title: 'Not allowed', text: 'Only the Brand Lead can manage users.' },
} as const;

/** Full-page 404 / 403 message with a way back to the board (docs/design/NotFound.dc.html). */
export function ErrorPage({ kind }: { kind: 404 | 403 }) {
  return (
    <Main>
      <div>
        <Code>{kind}</Code>
        <Title>{COPY[kind].title}</Title>
        <Text>{COPY[kind].text}</Text>
        <ButtonLink variant="primary" href="/board">
          Back to the board
        </ButtonLink>
      </div>
    </Main>
  );
}
