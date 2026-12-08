export type IconName =
  | 'add'
  | 'alarm'
  | 'arrow-right'
  | 'bell'
  | 'calendar'
  | 'calendar-add'
  | 'calendar-range'
  | 'check'
  | 'check-fill'
  | 'check-ring'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-up'
  | 'clock'
  | 'close'
  | 'cloud'
  | 'desktop'
  | 'download'
  | 'edit'
  | 'folder'
  | 'home'
  | 'info'
  | 'layers'
  | 'lightning'
  | 'lock'
  | 'mail'
  | 'moon'
  | 'more'
  | 'refresh'
  | 'search'
  | 'settings'
  | 'sign-out'
  | 'sliders'
  | 'star'
  | 'star-fill'
  | 'sun'
  | 'trash';

export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export const ICON_SIZE_PX: Record<IconSize, number> = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
  '2xl': 40,
};

export type IconTone =
  | 'inherit'
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger';

export type IconCategory =
  | 'Navigation'
  | 'Task Management'
  | 'Productivity'
  | 'Interface Controls';

export interface IconRegistryEntry {
  name: IconName;
  label: string;
  category: IconCategory;
  figmaNodeId: string;
  figmaSymbolName: string;
  keywords: string[];
  rawSvg: string;
}

export const FIGMA_ICON_SOURCE = {
  packName: 'Lets Icons v1.0 — Free Icon Pack (1800+ Icons)',
  fileKey: 'OVRH5xtd1ojJF3YQ2CJCbS',
  libraryNodeId: '2165:6462',
  pageNodeId: '2:27',
} as const;
