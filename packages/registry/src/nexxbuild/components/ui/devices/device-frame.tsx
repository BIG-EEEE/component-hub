import type { CSSProperties, ReactNode } from 'react';

/**
 * DeviceFrame: pure CSS device mockups, no images. Drop any screen (a page, an app, an iframe)
 * inside and it renders at the device's real logical resolution, then scales to fit.
 * Sizes are the published point sizes of each device, so responsive layouts behave as they would on the real thing.
 */
export type DeviceId =
  | 'iphone-11' | 'iphone-12' | 'iphone-13' | 'iphone-14' | 'iphone-14-pro' | 'iphone-15' | 'iphone-15-pro'
  | 'iphone-16' | 'iphone-16-pro' | 'iphone-17' | 'iphone-17-pro' | 'iphone-17-pro-max' | 'iphone-air'
  | 'iphone-duo' | 'macbook-air-13' | 'macbook-pro-14' | 'macbook-pro-16';

export type DeviceColor = 'black' | 'silver' | 'gold' | 'blue' | 'natural';

type Spec = {
  label: string; kind: 'phone' | 'duo' | 'laptop';
  w: number; h: number; bezel: number; radius: number;
  top: 'notch' | 'small-notch' | 'island' | 'none';
};

export const DEVICES: Record<DeviceId, Spec> = {
  'iphone-11': { label: 'iPhone 11', kind: 'phone', w: 414, h: 896, bezel: 16, radius: 50, top: 'notch' },
  'iphone-12': { label: 'iPhone 12', kind: 'phone', w: 390, h: 844, bezel: 11, radius: 52, top: 'notch' },
  'iphone-13': { label: 'iPhone 13', kind: 'phone', w: 390, h: 844, bezel: 11, radius: 52, top: 'small-notch' },
  'iphone-14': { label: 'iPhone 14', kind: 'phone', w: 390, h: 844, bezel: 11, radius: 52, top: 'small-notch' },
  'iphone-14-pro': { label: 'iPhone 14 Pro', kind: 'phone', w: 393, h: 852, bezel: 10, radius: 56, top: 'island' },
  'iphone-15': { label: 'iPhone 15', kind: 'phone', w: 393, h: 852, bezel: 10, radius: 56, top: 'island' },
  'iphone-15-pro': { label: 'iPhone 15 Pro', kind: 'phone', w: 393, h: 852, bezel: 8, radius: 56, top: 'island' },
  'iphone-16': { label: 'iPhone 16', kind: 'phone', w: 393, h: 852, bezel: 10, radius: 56, top: 'island' },
  'iphone-16-pro': { label: 'iPhone 16 Pro', kind: 'phone', w: 402, h: 874, bezel: 8, radius: 58, top: 'island' },
  'iphone-17': { label: 'iPhone 17', kind: 'phone', w: 402, h: 874, bezel: 9, radius: 58, top: 'island' },
  'iphone-17-pro': { label: 'iPhone 17 Pro', kind: 'phone', w: 402, h: 874, bezel: 8, radius: 58, top: 'island' },
  'iphone-17-pro-max': { label: 'iPhone 17 Pro Max', kind: 'phone', w: 440, h: 956, bezel: 8, radius: 62, top: 'island' },
  'iphone-air': { label: 'iPhone Air', kind: 'phone', w: 420, h: 912, bezel: 7, radius: 60, top: 'island' },
  'iphone-duo': { label: 'iPhone Duo (dual screen)', kind: 'duo', w: 360, h: 740, bezel: 10, radius: 34, top: 'none' },
  'macbook-air-13': { label: 'MacBook Air 13"', kind: 'laptop', w: 1470, h: 956, bezel: 18, radius: 26, top: 'notch' },
  'macbook-pro-14': { label: 'MacBook Pro 14"', kind: 'laptop', w: 1512, h: 982, bezel: 14, radius: 24, top: 'notch' },
  'macbook-pro-16': { label: 'MacBook Pro 16"', kind: 'laptop', w: 1728, h: 1117, bezel: 14, radius: 24, top: 'notch' },
};

const BODY: Record<DeviceColor, { frame: string; edge: string; base: string }> = {
  black: { frame: '#1b1b1d', edge: '#3a3a3d', base: '#2a2a2c' },
  silver: { frame: '#d9dadc', edge: '#f4f4f5', base: '#c9cacd' },
  gold: { frame: '#e6d3b8', edge: '#f7ead4', base: '#d9c4a4' },
  blue: { frame: '#4d6786', edge: '#7690b0', base: '#415a78' },
  natural: { frame: '#8c8a85', edge: '#b7b5ae', base: '#7b7974' },
};

function StatusBar({ light, time, padX }: { light: boolean; time: string; padX: number }) {
  const c = light ? '#fff' : '#000';
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 54, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `14px ${padX}px 0`, color: c, zIndex: 30, pointerEvents: 'none', font: '600 16px/1 -apple-system, "SF Pro Text", system-ui, sans-serif' }}>
      <span>{time}</span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <svg width="18" height="12" viewBox="0 0 18 12" fill={c}><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="17" height="12" viewBox="0 0 17 12" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round"><path d="M1.5 4.3a10 10 0 0 1 14 0" /><path d="M4 7a6.4 6.4 0 0 1 9 0" /><circle cx="8.5" cy="10" r="1" fill={c} stroke="none" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x="0.5" y="0.5" width="22" height="12" rx="3.6" stroke={c} opacity=".4" /><rect x="2" y="2" width="19" height="9" rx="2.4" fill={c} /><path d="M24.2 4.5v4c.9-.3 1.5-1.1 1.5-2s-.6-1.7-1.5-2z" fill={c} opacity=".5" /></svg>
      </span>
    </div>
  );
}

function Scaled({ w, h, scale, children }: { w: number; h: number; scale: number; children: ReactNode }) {
  return (
    <div style={{ width: w * scale, height: h * scale, position: 'relative', flex: 'none' }}>
      <div style={{ width: w, height: h, position: 'absolute', top: 0, left: 0, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
    </div>
  );
}

function Screen({ w, h, radius, bg, children, style }: { w: number; h: number; radius: number; bg: string; children: ReactNode; style?: CSSProperties }) {
  return <div style={{ position: 'relative', width: w, height: h, borderRadius: radius, overflow: 'hidden', background: bg, ...style }}>{children}</div>;
}

export type DeviceFrameProps = {
  device?: DeviceId;
  color?: DeviceColor;
  /** 1 = the device's real point size. 0.5 is half size. */
  scale?: number;
  /** The screen content. It is laid out at the device's real width and height. */
  children?: ReactNode;
  /** Duo only: the right-hand screen. */
  secondary?: ReactNode;
  /** Screen background behind your content. */
  screenBg?: string;
  /** Show the status bar on phones (time, signal, wifi, battery). */
  statusBar?: boolean;
  /** Light status bar and home indicator, for dark screens. */
  lightContent?: boolean;
  time?: string;
  className?: string;
};

export function DeviceFrame({ device = 'iphone-17-pro', color = 'black', scale = 0.5, children, secondary, screenBg = '#ffffff', statusBar = true, lightContent = false, time = '9:41', className }: DeviceFrameProps) {
  const s = DEVICES[device];
  const body = BODY[color];
  const ring = `inset 0 0 0 2px ${body.edge}, inset 0 0 0 4px rgba(0,0,0,.55)`;

  if (s.kind === 'laptop') {
    const lidW = s.w + s.bezel * 2;
    const lidH = s.h + s.bezel * 2 - 6;
    const baseW = lidW + 90;
    const natH = lidH + 30;
    return (
      <Scaled w={baseW} h={natH} scale={scale}>
        <div className={className} role="img" aria-label={s.label + ' mockup'} style={{ width: baseW, height: natH, position: 'relative' }}>
          <div style={{ position: 'absolute', left: 45, top: 0, width: lidW, height: lidH, background: '#050506', borderRadius: `${s.radius}px ${s.radius}px 6px 6px`, boxShadow: `0 0 0 3px ${body.frame}, 0 0 0 4px ${body.edge}` }}>
            <Screen w={s.w} h={s.h} radius={10} bg={screenBg} style={{ position: 'absolute', left: s.bezel, top: s.bezel - 4 }}>
              {children}
              <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: 190, height: 32, background: '#050506', borderRadius: '0 0 14px 14px', zIndex: 30 }}>
                <span style={{ position: 'absolute', left: '50%', top: 11, width: 9, height: 9, marginLeft: -4, borderRadius: 9, background: '#0e1a2c', boxShadow: 'inset 0 0 0 2px #1c2a40' }} />
              </div>
            </Screen>
          </div>
          <div style={{ position: 'absolute', left: 0, top: lidH - 4, width: baseW, height: 34, background: `linear-gradient(180deg, ${body.edge} 0%, ${body.base} 35%, ${body.frame} 100%)`, borderRadius: '2px 2px 40px 40px / 2px 2px 26px 26px', boxShadow: '0 22px 40px rgba(0,0,0,.35)' }}>
            <div style={{ position: 'absolute', left: '50%', top: 0, transform: 'translateX(-50%)', width: 250, height: 11, background: `linear-gradient(180deg, rgba(0,0,0,.32), ${body.base})`, borderRadius: '0 0 16px 16px' }} />
          </div>
        </div>
      </Scaled>
    );
  }

  if (s.kind === 'duo') {
    const hinge = 26;
    const natW = s.w * 2 + hinge + s.bezel * 2;
    const natH = s.h + s.bezel * 2;
    const panel = (node: ReactNode) => (
      <Screen w={s.w} h={s.h} radius={s.radius - s.bezel + 6} bg={screenBg}>
        {node}
        {statusBar && <StatusBar light={lightContent} time={time} padX={26} />}
      </Screen>
    );
    return (
      <Scaled w={natW} h={natH} scale={scale}>
        <div className={className} role="img" aria-label={s.label + ' mockup'} style={{ width: natW, height: natH, position: 'relative', borderRadius: s.radius, background: body.frame, boxShadow: ring + ', 0 30px 60px rgba(0,0,0,.35)', display: 'flex', alignItems: 'center', padding: s.bezel }}>
          {panel(children)}
          <div style={{ width: hinge, height: s.h, background: `linear-gradient(90deg, ${body.base}, ${body.edge} 50%, ${body.base})`, boxShadow: 'inset 0 0 8px rgba(0,0,0,.5)' }} />
          {panel(secondary)}
        </div>
      </Scaled>
    );
  }

  const natW = s.w + s.bezel * 2;
  const natH = s.h + s.bezel * 2;
  const inner = s.radius - s.bezel;
  const notchW = s.top === 'notch' ? 209 : 162;
  const notchH = s.top === 'notch' ? 30 : 33;
  const padX = s.top === 'island' ? 52 : s.top === 'notch' ? 34 : 40;
  const btn = (extra: CSSProperties): CSSProperties => ({ position: 'absolute', width: 4, background: body.edge, borderRadius: 2, ...extra });
  return (
    <Scaled w={natW + 8} h={natH} scale={scale}>
      <div className={className} role="img" aria-label={s.label + ' mockup'} style={{ position: 'absolute', left: 4, top: 0, width: natW, height: natH, borderRadius: s.radius, background: body.frame, boxShadow: ring + ', 0 24px 40px -18px rgba(0,0,0,.45)', padding: s.bezel }}>
        <span style={btn({ left: -4, top: natH * 0.14, height: 28 })} />
        <span style={btn({ left: -4, top: natH * 0.2, height: 56 })} />
        <span style={btn({ left: -4, top: natH * 0.28, height: 56 })} />
        <span style={btn({ right: -4, top: natH * 0.24, height: 88 })} />
        <Screen w={s.w} h={s.h} radius={inner} bg={screenBg}>
          {children}
          {statusBar && <StatusBar light={lightContent} time={time} padX={padX} />}
          {s.top === 'island' && <span style={{ position: 'absolute', top: 11, left: '50%', width: 124, height: 36, marginLeft: -62, borderRadius: 20, background: '#000', zIndex: 40 }} />}
          {(s.top === 'notch' || s.top === 'small-notch') && <span style={{ position: 'absolute', top: 0, left: '50%', width: notchW, height: notchH, marginLeft: -notchW / 2, background: '#000', borderRadius: '0 0 22px 22px', zIndex: 40 }} />}
          <span style={{ position: 'absolute', bottom: 8, left: '50%', width: 138, height: 5, marginLeft: -69, borderRadius: 3, background: lightContent ? '#fff' : '#000', opacity: 0.9, zIndex: 40 }} />
        </Screen>
      </div>
    </Scaled>
  );
}
