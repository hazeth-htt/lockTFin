export interface TypographyToken {
  role: string;
  size: string;
  lineHeight: string;
  weight: number;
  letterSpacing: string;
  usage: string;
}

export const fontFamilies = {
  sans: '"Inter", -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif',
  mono: '"SF Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
} as const;

export const typographyScale: Record<
  'display' | 'pageTitle' | 'sectionTitle' | 'cardTitle' | 'body' | 'secondary' | 'caption',
  TypographyToken
> = {
  display: {
    role: 'Display',
    size: '36px',
    lineHeight: '1.15',
    weight: 600,
    letterSpacing: '-0.025em',
    usage: 'Hero greeting, showcase header, empty-state display metrics',
  },
  pageTitle: {
    role: 'Page title',
    size: '28px',
    lineHeight: '1.2',
    weight: 600,
    letterSpacing: '-0.02em',
    usage: 'Primary screen headings',
  },
  sectionTitle: {
    role: 'Section title',
    size: '22px',
    lineHeight: '1.28',
    weight: 600,
    letterSpacing: '-0.015em',
    usage: 'Major workspace panel titles',
  },
  cardTitle: {
    role: 'Card title',
    size: '18px',
    lineHeight: '1.35',
    weight: 600,
    letterSpacing: '-0.01em',
    usage: 'Card, modal, and project headers',
  },
  body: {
    role: 'Body',
    size: '15px',
    lineHeight: '1.5',
    weight: 400,
    letterSpacing: '0em',
    usage: 'Primary task titles, form controls, prose',
  },
  secondary: {
    role: 'Secondary text',
    size: '14px',
    lineHeight: '1.45',
    weight: 400,
    letterSpacing: '0em',
    usage: 'Supporting descriptions, sub-controls, compact metadata',
  },
  caption: {
    role: 'Caption',
    size: '12px',
    lineHeight: '1.35',
    weight: 500,
    letterSpacing: '0em',
    usage: 'Timestamps, weekday headers, helper text, subtle counts',
  },
};
