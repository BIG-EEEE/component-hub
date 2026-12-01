'use client';
import { useState } from 'react';
import { DEVICES, DeviceFrame, type DeviceColor, type DeviceId } from '../../../ui/devices/device-frame';

const COLORS: DeviceColor[] = ['black', 'silver', 'gold', 'blue', 'natural'];
const SWATCH: Record<DeviceColor, string> = { black: '#1b1b1d', silver: '#d9dadc', gold: '#e6d3b8', blue: '#4d6786', natural: '#8c8a85' };

function AppScreen({ wide }: { wide?: boolean }) {
  const card = { background: '#fff', borderRadius: 18, padding: 18, boxShadow: '0 1px 2px rgba(0,0,0,.06)' } as const;
  return (
    <div style={{ width: '100%', height: '100%', background: 'linear-gradient(180deg,#eef2ff,#f8fafc)', fontFamily: 'system-ui, sans-serif', color: '#0f172a', display: 'flex', flexDirection: wide ? 'row' : 'column', padding: wide ? 0 : '64px 20px 0', gap: wide ? 0 : 14 }}>
      {wide && (
        <div style={{ width: 260, background: '#0f172a', color: '#e2e8f0', padding: '60px 22px', display: 'grid', alignContent: 'start', gap: 14, fontSize: 18 }}>
          <b style={{ fontSize: 22, color: '#fff' }}>NexxBuild</b>
          {['Overview', 'Components', 'Icons', 'Guides', 'Support'].map((t, i) => <span key={t} style={{ opacity: i ? 0.7 : 1 }}>{t}</span>)}
        </div>
      )}
      <div style={{ flex: 1, padding: wide ? '60px 40px' : 0, display: 'grid', alignContent: 'start', gap: 14 }}>
        <div><div style={{ fontSize: wide ? 38 : 30, fontWeight: 700, letterSpacing: '-0.03em' }}>Your screen here</div><div style={{ fontSize: wide ? 18 : 15, color: '#64748b', marginTop: 4 }}>Any page or app renders at real size inside the frame.</div></div>
        <div style={{ display: 'grid', gridTemplateColumns: wide ? 'repeat(3, 1fr)' : '1fr 1fr', gap: 14 }}>
          {[['Visitors', '12.4k'], ['Installs', '3,180'], ['Rating', '4.9']].slice(0, wide ? 3 : 2).map(([k, v]) => <div key={k} style={card}><div style={{ fontSize: 14, color: '#64748b' }}>{k}</div><div style={{ fontSize: wide ? 34 : 28, fontWeight: 700, marginTop: 6 }}>{v}</div></div>)}
        </div>
        <div style={{ ...card, height: wide ? 300 : 190, background: 'linear-gradient(135deg,#a3e635,#22d3ee)' }} />
        {!wide && <div style={card}><b>Ship faster</b><div style={{ color: '#64748b', marginTop: 4, fontSize: 14 }}>Free, copy-paste components.</div></div>}
      </div>
    </div>
  );
}

const ORDER = Object.keys(DEVICES) as DeviceId[];

export default function Preview() {
  const [device, setDevice] = useState<DeviceId>('iphone-17-pro');
  const [color, setColor] = useState<DeviceColor>('black');
  const s = DEVICES[device];
  const total = s.kind === 'laptop' ? s.w + s.bezel * 2 + 90 : s.kind === 'duo' ? s.w * 2 + 26 + s.bezel * 2 : s.w + s.bezel * 2 + 8;
  const height = s.kind === 'laptop' ? s.h + s.bezel * 2 + 24 : s.h + s.bezel * 2;
  const scale = Math.min(400 / height, 560 / total);
  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="flex flex-wrap justify-center gap-1.5">
        {ORDER.map((d) => (
          <button key={d} type="button" onClick={() => setDevice(d)} aria-pressed={d === device}
            className={'rounded-full border px-2.5 py-1 text-[12px] ' + (d === device ? 'border-transparent bg-accent text-on-accent' : 'border-border text-text-secondary hover:text-text-primary')}>
            {DEVICES[d].label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2" role="group" aria-label="Colour">
        {COLORS.map((c) => (
          <button key={c} type="button" aria-label={c} aria-pressed={c === color} onClick={() => setColor(c)}
            style={{ background: SWATCH[c] }} className={'size-6 rounded-full border-2 ' + (c === color ? 'border-accent' : 'border-border')} />
        ))}
      </div>
      <div className="flex min-h-[420px] items-center justify-center overflow-hidden py-2">
        <DeviceFrame device={device} color={color} scale={scale} secondary={s.kind === 'duo' ? <AppScreen /> : undefined}>
          <AppScreen wide={s.kind === 'laptop'} />
        </DeviceFrame>
      </div>
    </div>
  );
}
