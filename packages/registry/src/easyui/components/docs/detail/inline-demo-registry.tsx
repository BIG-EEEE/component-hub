import { lazyWithPreload } from '../../../lib/lazy-preload';

export const INLINE_DEMO_COMPONENTS = {
  AvatarStackShowcase: lazyWithPreload(() => import('./demos/avatar-stack.demo'), 'default'),
  GlyphMatrixShowcase: lazyWithPreload(() => import('./demos/glyph-matrix.demo'), 'default'),
  AnimatedNumberShowcase: lazyWithPreload(() => import('./demos/animated-number.demo'), 'default'),
  SpotlightSearchShowcase: lazyWithPreload(() => import('./demos/spotlight-search.demo'), 'default'),
  TorqueDialShowcase: lazyWithPreload(() => import('./demos/torque-dial.demo'), 'default'),
  SheetDemo: lazyWithPreload(() => import('./demos/sheet.demo'), 'default'),
  MorphingMegaMenuDemo: lazyWithPreload(() => import('./demos/morphing-mega-menu.demo'), 'default'),
  InteractiveAreaChartDemo: lazyWithPreload(() => import('./demos/interactive-area-chart.demo'), 'default'),
  ThinkingOrbDemo: lazyWithPreload(() => import('./demos/thinking-orb.demo'), 'default'),
} as const;
