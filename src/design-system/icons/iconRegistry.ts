import addSvg from './assets/add.svg?raw';
import alarmSvg from './assets/alarm.svg?raw';
import arrowRightSvg from './assets/arrow-right.svg?raw';
import bellSvg from './assets/bell.svg?raw';
import calendarAddSvg from './assets/calendar-add.svg?raw';
import calendarRangeSvg from './assets/calendar-range.svg?raw';
import calendarSvg from './assets/calendar.svg?raw';
import checkFillSvg from './assets/check-fill.svg?raw';
import checkRingSvg from './assets/check-ring.svg?raw';
import checkSvg from './assets/check.svg?raw';
import chevronDownSvg from './assets/chevron-down.svg?raw';
import chevronLeftSvg from './assets/chevron-left.svg?raw';
import chevronRightSvg from './assets/chevron-right.svg?raw';
import chevronUpSvg from './assets/chevron-up.svg?raw';
import clockSvg from './assets/clock.svg?raw';
import closeSvg from './assets/close.svg?raw';
import cloudSvg from './assets/cloud.svg?raw';
import desktopSvg from './assets/desktop.svg?raw';
import downloadSvg from './assets/download.svg?raw';
import editSvg from './assets/edit.svg?raw';
import eyeOffSvg from './assets/eye-off.svg?raw';
import eyeSvg from './assets/eye.svg?raw';
import folderSvg from './assets/folder.svg?raw';
import homeSvg from './assets/home.svg?raw';
import infoSvg from './assets/info.svg?raw';
import layersSvg from './assets/layers.svg?raw';
import lightningSvg from './assets/lightning.svg?raw';
import lockSvg from './assets/lock.svg?raw';
import mailSvg from './assets/mail.svg?raw';
import moonSvg from './assets/moon.svg?raw';
import moreSvg from './assets/more.svg?raw';
import refreshSvg from './assets/refresh.svg?raw';
import searchSvg from './assets/search.svg?raw';
import settingsSvg from './assets/settings.svg?raw';
import signOutSvg from './assets/sign-out.svg?raw';
import slidersSvg from './assets/sliders.svg?raw';
import starFillSvg from './assets/star-fill.svg?raw';
import starSvg from './assets/star.svg?raw';
import sunSvg from './assets/sun.svg?raw';
import trashSvg from './assets/trash.svg?raw';

import type { IconName, IconRegistryEntry } from './iconTypes';

export const ICON_REGISTRY: Record<IconName, IconRegistryEntry> = {
  home: {
    name: 'home',
    label: 'Home',
    category: 'Navigation',
    figmaNodeId: '2165:7427',
    figmaSymbolName: 'Home',
    keywords: ['home', 'planner', 'main', 'overview'],
    rawSvg: homeSvg,
  },
  'arrow-right': {
    name: 'arrow-right',
    label: 'Arrow Right',
    category: 'Navigation',
    figmaNodeId: '2165:4814',
    figmaSymbolName: 'Arrow_right',
    keywords: ['arrow', 'forward', 'next', 'navigate'],
    rawSvg: arrowRightSvg,
  },
  'chevron-left': {
    name: 'chevron-left',
    label: 'Chevron Left',
    category: 'Navigation',
    figmaNodeId: '2165:4844',
    figmaSymbolName: 'Expand_left',
    keywords: ['back', 'previous', 'month', 'left'],
    rawSvg: chevronLeftSvg,
  },
  'chevron-right': {
    name: 'chevron-right',
    label: 'Chevron Right',
    category: 'Navigation',
    figmaNodeId: '2165:4846',
    figmaSymbolName: 'Expand_right',
    keywords: ['next', 'forward', 'month', 'right'],
    rawSvg: chevronRightSvg,
  },
  'chevron-down': {
    name: 'chevron-down',
    label: 'Chevron Down',
    category: 'Navigation',
    figmaNodeId: '2165:4850',
    figmaSymbolName: 'Expand_down',
    keywords: ['expand', 'dropdown', 'collapse', 'down'],
    rawSvg: chevronDownSvg,
  },
  'chevron-up': {
    name: 'chevron-up',
    label: 'Chevron Up',
    category: 'Navigation',
    figmaNodeId: '2165:4848',
    figmaSymbolName: 'Expand_up',
    keywords: ['collapse', 'up', 'accordion'],
    rawSvg: chevronUpSvg,
  },
  'sign-out': {
    name: 'sign-out',
    label: 'Sign Out',
    category: 'Navigation',
    figmaNodeId: '2165:1582',
    figmaSymbolName: 'Sign_out_circle',
    keywords: ['logout', 'sign out', 'exit', 'account'],
    rawSvg: signOutSvg,
  },
  add: {
    name: 'add',
    label: 'Add',
    category: 'Task Management',
    figmaNodeId: '2165:14',
    figmaSymbolName: 'Add_round_fill',
    keywords: ['add', 'new', 'create', 'quick add', 'plus'],
    rawSvg: addSvg,
  },
  check: {
    name: 'check',
    label: 'Check',
    category: 'Task Management',
    figmaNodeId: '2165:3302',
    figmaSymbolName: 'Done_round',
    keywords: ['done', 'complete', 'tick', 'check'],
    rawSvg: checkSvg,
  },
  'check-fill': {
    name: 'check-fill',
    label: 'Check Fill',
    category: 'Task Management',
    figmaNodeId: '2165:3304',
    figmaSymbolName: 'Done_round_fill',
    keywords: ['done', 'completed', 'active check'],
    rawSvg: checkFillSvg,
  },
  'check-ring': {
    name: 'check-ring',
    label: 'Check Ring',
    category: 'Task Management',
    figmaNodeId: '2165:3276',
    figmaSymbolName: 'Check_ring_round',
    keywords: ['completed', 'success', 'verified', 'task done'],
    rawSvg: checkRingSvg,
  },
  edit: {
    name: 'edit',
    label: 'Edit',
    category: 'Task Management',
    figmaNodeId: '2165:508',
    figmaSymbolName: 'Edit',
    keywords: ['edit', 'rename', 'modify', 'pencil'],
    rawSvg: editSvg,
  },
  trash: {
    name: 'trash',
    label: 'Delete',
    category: 'Task Management',
    figmaNodeId: '2165:7563',
    figmaSymbolName: 'Trash',
    keywords: ['delete', 'remove', 'trash'],
    rawSvg: trashSvg,
  },
  folder: {
    name: 'folder',
    label: 'Project Folder',
    category: 'Task Management',
    figmaNodeId: '2165:2957',
    figmaSymbolName: 'Folder',
    keywords: ['project', 'folder', 'group', 'goal'],
    rawSvg: folderSvg,
  },
  layers: {
    name: 'layers',
    label: 'Phases / Layers',
    category: 'Task Management',
    figmaNodeId: '2165:6743',
    figmaSymbolName: 'Layers',
    keywords: ['phase', 'layers', 'design system', 'tokens'],
    rawSvg: layersSvg,
  },
  star: {
    name: 'star',
    label: 'Priority Star',
    category: 'Task Management',
    figmaNodeId: '2165:6354',
    figmaSymbolName: 'Star',
    keywords: ['mit', 'priority', 'star', 'important'],
    rawSvg: starSvg,
  },
  'star-fill': {
    name: 'star-fill',
    label: 'Priority Star Filled',
    category: 'Task Management',
    figmaNodeId: '2165:6454',
    figmaSymbolName: 'Star_fill',
    keywords: ['mit', 'priority active', 'starred'],
    rawSvg: starFillSvg,
  },
  calendar: {
    name: 'calendar',
    label: 'Calendar',
    category: 'Productivity',
    figmaNodeId: '2165:139',
    figmaSymbolName: 'Calendar',
    keywords: ['date', 'calendar', 'today', 'schedule'],
    rawSvg: calendarSvg,
  },
  'calendar-add': {
    name: 'calendar-add',
    label: 'Schedule Date',
    category: 'Productivity',
    figmaNodeId: '2165:222',
    figmaSymbolName: 'Calendar_add',
    keywords: ['reschedule', 'add date', 'schedule'],
    rawSvg: calendarAddSvg,
  },
  'calendar-range': {
    name: 'calendar-range',
    label: 'Date Range',
    category: 'Productivity',
    figmaNodeId: '2165:125',
    figmaSymbolName: 'Date_range',
    keywords: ['phase dates', 'range', 'timeline', 'month'],
    rawSvg: calendarRangeSvg,
  },
  clock: {
    name: 'clock',
    label: 'Time',
    category: 'Productivity',
    figmaNodeId: '2165:5400',
    figmaSymbolName: 'Time',
    keywords: ['time', 'hour', 'reminder', 'schedule'],
    rawSvg: clockSvg,
  },
  alarm: {
    name: 'alarm',
    label: 'Alarm / Deadline',
    category: 'Productivity',
    figmaNodeId: '2165:6925',
    figmaSymbolName: 'Alarm',
    keywords: ['deadline', 'alarm', 'overdue', 'timer'],
    rawSvg: alarmSvg,
  },
  bell: {
    name: 'bell',
    label: 'Notifications',
    category: 'Productivity',
    figmaNodeId: '2165:1642',
    figmaSymbolName: 'Bell',
    keywords: ['notification', 'reminder', 'alert'],
    rawSvg: bellSvg,
  },
  lightning: {
    name: 'lightning',
    label: 'Focus / Streak',
    category: 'Productivity',
    figmaNodeId: '2165:2555',
    figmaSymbolName: 'Lightning_fill',
    keywords: ['focus', 'lock in', 'streak', 'quick'],
    rawSvg: lightningSvg,
  },
  cloud: {
    name: 'cloud',
    label: 'Cloud Sync',
    category: 'Productivity',
    figmaNodeId: '2165:6127',
    figmaSymbolName: 'Cloud',
    keywords: ['supabase', 'online', 'sync', 'cloud'],
    rawSvg: cloudSvg,
  },
  refresh: {
    name: 'refresh',
    label: 'Rebalance / Sync',
    category: 'Productivity',
    figmaNodeId: '2165:4732',
    figmaSymbolName: 'Refresh',
    keywords: ['rebalance', 'sync', 'shift', 'reset'],
    rawSvg: refreshSvg,
  },
  search: {
    name: 'search',
    label: 'Search',
    category: 'Interface Controls',
    figmaNodeId: '2165:528',
    figmaSymbolName: 'Search',
    keywords: ['search', 'find', 'filter'],
    rawSvg: searchSvg,
  },
  settings: {
    name: 'settings',
    label: 'Settings',
    category: 'Interface Controls',
    figmaNodeId: '2165:500',
    figmaSymbolName: 'Setting_line',
    keywords: ['settings', 'preferences', 'config'],
    rawSvg: settingsSvg,
  },
  sliders: {
    name: 'sliders',
    label: 'Adjust / Filter',
    category: 'Interface Controls',
    figmaNodeId: '2165:497',
    figmaSymbolName: 'Filter_alt',
    keywords: ['filter', 'adjust', 'rebalance', 'controls'],
    rawSvg: slidersSvg,
  },
  close: {
    name: 'close',
    label: 'Close',
    category: 'Interface Controls',
    figmaNodeId: '2165:259',
    figmaSymbolName: 'Close_round',
    keywords: ['close', 'cancel', 'dismiss', 'x'],
    rawSvg: closeSvg,
  },
  more: {
    name: 'more',
    label: 'More Options',
    category: 'Interface Controls',
    figmaNodeId: '2165:4144',
    figmaSymbolName: 'Meatballs_menu',
    keywords: ['more', 'menu', 'actions', 'options'],
    rawSvg: moreSvg,
  },
  info: {
    name: 'info',
    label: 'Info / Notice',
    category: 'Interface Controls',
    figmaNodeId: '2165:535',
    figmaSymbolName: 'Info',
    keywords: ['info', 'warning', 'help', 'notice'],
    rawSvg: infoSvg,
  },
  lock: {
    name: 'lock',
    label: 'Security / Lock',
    category: 'Interface Controls',
    figmaNodeId: '2165:3591',
    figmaSymbolName: 'Lock',
    keywords: ['lock', 'auth', 'password', 'security'],
    rawSvg: lockSvg,
  },
  mail: {
    name: 'mail',
    label: 'Email',
    category: 'Interface Controls',
    figmaNodeId: '2165:6624',
    figmaSymbolName: 'Message',
    keywords: ['email', 'mail', 'account', 'login'],
    rawSvg: mailSvg,
  },
  download: {
    name: 'download',
    label: 'Export / Download',
    category: 'Interface Controls',
    figmaNodeId: '2165:3412',
    figmaSymbolName: 'Import',
    keywords: ['download', 'export', 'backup', 'json'],
    rawSvg: downloadSvg,
  },
  desktop: {
    name: 'desktop',
    label: 'Desktop App',
    category: 'Interface Controls',
    figmaNodeId: '2165:4370',
    figmaSymbolName: 'Desktop',
    keywords: ['mac', 'desktop', 'responsive', 'preview'],
    rawSvg: desktopSvg,
  },
  sun: {
    name: 'sun',
    label: 'Light Theme',
    category: 'Interface Controls',
    figmaNodeId: '2165:6070',
    figmaSymbolName: 'Sunlight',
    keywords: ['sun', 'light mode', 'day', 'theme'],
    rawSvg: sunSvg,
  },
  moon: {
    name: 'moon',
    label: 'Dark Theme',
    category: 'Interface Controls',
    figmaNodeId: '2165:6011',
    figmaSymbolName: 'Moon',
    keywords: ['moon', 'dark mode', 'night', 'theme'],
    rawSvg: moonSvg,
  },
  eye: {
    name: 'eye',
    label: 'Show Password',
    category: 'Interface Controls',
    figmaNodeId: '2165:7001',
    figmaSymbolName: 'View',
    keywords: ['eye', 'show', 'password', 'visible'],
    rawSvg: eyeSvg,
  },
  'eye-off': {
    name: 'eye-off',
    label: 'Hide Password',
    category: 'Interface Controls',
    figmaNodeId: '2165:7002',
    figmaSymbolName: 'View_hide',
    keywords: ['eye-off', 'hide', 'password', 'secret'],
    rawSvg: eyeOffSvg,
  },
};

export const ICON_LIST: IconRegistryEntry[] = Object.values(ICON_REGISTRY);
