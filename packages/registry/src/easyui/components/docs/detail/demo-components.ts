import React from 'react';
import { lazyWithPreload, type PreloadableComponent } from '../../../lib/lazy-preload';

function lazyNamed<T extends React.ComponentType<any>>(
  loader: () => Promise<Record<string, unknown>>,
  exportName: string,
): PreloadableComponent<T> {
  return lazyWithPreload(loader, exportName);
}

// Keep each implementation in its own dynamic import. Multiple exports from a
// shared module still share Vite's module chunk and cache.
export const DEMO_COMPONENTS = {
  DynamicIsland: lazyNamed(() => import('../../ui/DynamicIsland'), 'DynamicIsland'),
  MagneticButton: lazyNamed(() => import('../../ui/MagneticButton'), 'MagneticButton'),
  SpotlightCard: lazyNamed(() => import('../../ui/SpotlightCard'), 'SpotlightCard'),
  ExpandableSearch: lazyNamed(() => import('../../ui/ExpandableSearch'), 'ExpandableSearch'),
  FloatingActionDock: lazyNamed(() => import('../../ui/FloatingActionDock'), 'FloatingActionDock'),
  NotificationStack: lazyNamed(() => import('../../ui/NotificationStack'), 'NotificationStack'),
  MorphingDialog: lazyNamed(() => import('../../ui/MorphingDialog'), 'MorphingDialog'),
  MetricHUD: lazyNamed(() => import('../../ui/MetricHUD'), 'MetricHUD'),
  UndoToast: lazyNamed(() => import('../../ui/UndoToast'), 'UndoToast'),
  AnimatedNumber: lazyNamed(() => import('../../ui/AnimatedNumber'), 'AnimatedNumber'),
  AirportMatrixClock: lazyNamed(() => import('../../ui/AirportMatrixClock'), 'AirportMatrixClock'),
  SpotlightSearch: lazyNamed(() => import('../../ui/SpotlightSearch'), 'SpotlightSearch'),
  TorqueDial: lazyNamed(() => import('../../ui/TorqueDial'), 'TorqueDial'),
  PillNavigation: lazyNamed(() => import('../../ui/PillNavigation'), 'PillNavigation'),
  TextScrambleDecoder: lazyNamed(() => import('../../ui/TextScrambleDecoder'), 'TextScrambleDecoder'),
  MacOSFolderCards: lazyNamed(() => import('../../ui/MacOSFolderCards'), 'MacOSFolderCards'),
  WalletCard: lazyNamed(() => import('../../ui/WalletCard'), 'WalletCard'),
  ProfileCard: lazyNamed(() => import('../../ui/ProfileCard'), 'ProfileCard'),
  GooeyMenu: lazyNamed(() => import('../../ui/GooeyMenu'), 'GooeyMenu'),
  LiquidToggle: lazyNamed(() => import('../../ui/LiquidToggle'), 'LiquidToggle'),
  StretchSwitch: lazyNamed(() => import('../../ui/StretchSwitch'), 'StretchSwitch'),
  Pricing: lazyNamed(() => import('../../ui/Pricing'), 'Pricing'),
  OTPInput: lazyNamed(() => import('../../ui/OtpInput'), 'OTPInput'),
  ThinkingOrb: lazyNamed(() => import('../../ui/ThinkingOrb'), 'ThinkingOrb'),
  StackedCards: lazyNamed(() => import('../../ui/StackedCards'), 'StackedCards'),
  AvatarStack: lazyNamed(() => import('../../ui/AvatarStack'), 'AvatarStack'),
  GlyphMatrix: lazyNamed(() => import('../../ui/GlyphMatrix'), 'GlyphMatrix'),
  Sheet: lazyNamed(() => import('../../ui/sheet'), 'Sheet'),
  SheetTrigger: lazyNamed(() => import('../../ui/sheet'), 'SheetTrigger'),
  SheetContent: lazyNamed(() => import('../../ui/sheet'), 'SheetContent'),
  SheetHeader: lazyNamed(() => import('../../ui/sheet'), 'SheetHeader'),
  SheetTitle: lazyNamed(() => import('../../ui/sheet'), 'SheetTitle'),
  SheetDescription: lazyNamed(() => import('../../ui/sheet'), 'SheetDescription'),
  SheetBody: lazyNamed(() => import('../../ui/sheet'), 'SheetBody'),
  SheetFooter: lazyNamed(() => import('../../ui/sheet'), 'SheetFooter'),
  SheetClose: lazyNamed(() => import('../../ui/sheet'), 'SheetClose'),
  MorphingMegaMenu: lazyNamed(() => import('../../ui/MorphingMegaMenu'), 'MorphingMegaMenu'),
  InteractiveAreaChart: lazyNamed(() => import('../../ui/InteractiveAreaChart'), 'InteractiveAreaChart'),
  BarChart: lazyNamed(() => import('../../ui/BarChart'), 'BarChart'),
  DonutChart: lazyNamed(() => import('../../ui/DonutChart'), 'DonutChart'),
  StatCard: lazyNamed(() => import('../../ui/StatCard'), 'StatCard'),
  StatGrid: lazyNamed(() => import('../../ui/StatCard'), 'StatGrid'),
  FunnelChart: lazyNamed(() => import('../../ui/FunnelChart'), 'FunnelChart'),
  LiveLineChart: lazyNamed(() => import('../../ui/LiveLineChart'), 'LiveLineChart'),
  ActivityHeatmap: lazyNamed(() => import('../../ui/ActivityHeatmap'), 'ActivityHeatmap'),
  AIResponseLiveShowcase: lazyNamed(() => import('../sections/NewComponentsShowcase'), 'AIResponseLiveShowcase'),
  AdvancedDataTableLiveShowcase: lazyNamed(() => import('../sections/NewComponentsShowcase'), 'AdvancedDataTableLiveShowcase'),
} as const;
