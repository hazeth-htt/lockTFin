export type FontRole = 'display' | 'functional' | 'mono';

export interface TypographyToken {
  role: string;
  fontRole: FontRole;
  size: string;
  lineHeight: string;
  weight: number;
  letterSpacing: string;
  usage: string;
}

const SYSTEM_SANS_STACK =
  '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif';

export const fontFamilies = {
  display: SYSTEM_SANS_STACK,
  functional: SYSTEM_SANS_STACK,
  functionalVi: SYSTEM_SANS_STACK,
  sans: SYSTEM_SANS_STACK,
  mono: SYSTEM_SANS_STACK,
} as const;

export const typographyScale: Record<
  | 'brand'
  | 'pageTitle'
  | 'sectionTitle'
  | 'projectTitle'
  | 'phaseTitle'
  | 'dialogTitle'
  | 'taskTitle'
  | 'body'
  | 'button'
  | 'navigation'
  | 'metadata'
  | 'calendar',
  TypographyToken
> = {
  brand: {
    role: 'Brand',
    fontRole: 'display',
    size: '19px',
    lineHeight: '1.15',
    weight: 600,
    letterSpacing: '-0.015em',
    usage: 'Application wordmark (LOCK TF IN)',
  },
  pageTitle: {
    role: 'Page title',
    fontRole: 'display',
    size: '28px',
    lineHeight: '1.15',
    weight: 600,
    letterSpacing: '-0.02em',
    usage: 'Primary workspace headings (Hôm nay, Dự án, Auth headline)',
  },
  sectionTitle: {
    role: 'Section title',
    fontRole: 'display',
    size: '20px',
    lineHeight: '1.2',
    weight: 600,
    letterSpacing: '-0.015em',
    usage: 'Major workspace section headers (Công việc, Giai đoạn, Lịch)',
  },
  projectTitle: {
    role: 'Project title',
    fontRole: 'display',
    size: '18px',
    lineHeight: '1.2',
    weight: 600,
    letterSpacing: '-0.01em',
    usage: 'Project Card headers and Project Workspace title',
  },
  phaseTitle: {
    role: 'Phase title',
    fontRole: 'display',
    size: '17px',
    lineHeight: '1.28',
    weight: 600,
    letterSpacing: '-0.01em',
    usage: 'Selected phase header and roadmap stage headings',
  },
  dialogTitle: {
    role: 'Dialog title',
    fontRole: 'display',
    size: '21px',
    lineHeight: '1.2',
    weight: 600,
    letterSpacing: '-0.015em',
    usage: 'Modal and contextual editing dialog headings',
  },
  taskTitle: {
    role: 'Task title',
    fontRole: 'functional',
    size: '14px',
    lineHeight: '1.45',
    weight: 500,
    letterSpacing: '0em',
    usage: 'Daily and phase task list rows',
  },
  body: {
    role: 'Body',
    fontRole: 'functional',
    size: '14px',
    lineHeight: '1.5',
    weight: 400,
    letterSpacing: '0em',
    usage: 'General prose, form inputs, descriptions',
  },
  button: {
    role: 'Button',
    fontRole: 'functional',
    size: '13.5px',
    lineHeight: '1.3',
    weight: 500,
    letterSpacing: '0em',
    usage: 'Interactive controls, segmented filters, menus',
  },
  navigation: {
    role: 'Navigation',
    fontRole: 'functional',
    size: '13px',
    lineHeight: '1.4',
    weight: 500,
    letterSpacing: '0em',
    usage: 'Navigation rail tooltips, mobile tabs, breadcrumbs',
  },
  metadata: {
    role: 'Metadata',
    fontRole: 'functional',
    size: '12px',
    lineHeight: '1.4',
    weight: 400,
    letterSpacing: '0em',
    usage: 'Dates, times, counts, phase references, helper text',
  },
  calendar: {
    role: 'Calendar',
    fontRole: 'functional',
    size: '13px',
    lineHeight: '1.3',
    weight: 500,
    letterSpacing: '0em',
    usage: 'Weekly strip and month grid dates (tabular-nums)',
  },
};
