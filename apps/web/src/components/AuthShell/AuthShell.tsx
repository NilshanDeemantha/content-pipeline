'use client';
import type { ReactNode } from 'react';
import { useColorScheme } from '@mui/material/styles';
import { Moon, Sun } from 'lucide-react';
import type { StepTone } from '@/theme';
import {
  Brand,
  BrandName,
  BrandSub,
  Content,
  Footnote,
  Headline,
  Lead,
  Logo,
  Main,
  Root,
  Side,
  StepBox,
  StepDot,
  Steps,
  ThemeToggle,
} from './styles';

export type StepItem = { tone: StepTone; title: string; text: string };

/** Two-panel layout shared by the sign-in and set-new-password pages (docs/design/Login.dc.html). */
export function AuthShell({
  headline,
  lead,
  steps,
  children,
}: {
  headline: string;
  lead: string;
  steps: StepItem[];
  children: ReactNode;
}) {
  const { mode, systemMode, setMode } = useColorScheme();
  // 'system' follows the OS, so judge by what is actually showing.
  const dark = (mode === 'system' ? systemMode : mode) === 'dark';
  return (
    <Root>
      <Side aria-hidden="true">
        <Brand>
          <Logo>U</Logo>
          <div>
            <BrandName>Content Review Pipeline</BrandName>
            <BrandSub>Upview · Campaign assets</BrandSub>
          </div>
        </Brand>
        <div>
          <Headline>{headline}</Headline>
          <Lead>{lead}</Lead>
          <Steps>
            {steps.map((s) => (
              <StepBox key={s.title}>
                <StepDot tone={s.tone} />
                <div>
                  <b>{s.title}</b>
                  <br />
                  <span>{s.text}</span>
                </div>
              </StepBox>
            ))}
          </Steps>
        </div>
        <Footnote>Every action is written to the audit trail.</Footnote>
      </Side>
      <Main>
        <ThemeToggle
          variant="ghost"
          iconOnly
          onClick={() => setMode(dark ? 'light' : 'dark')}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </ThemeToggle>
        <Content>{children}</Content>
      </Main>
    </Root>
  );
}
