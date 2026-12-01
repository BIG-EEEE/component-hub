'use client';
import { useRef, useState } from 'react';
import { DEVICES, DEVICE_IDS, DeviceFrame, exportDevicePng, type DeviceId, type ScreenImage } from '../../../ui/devices/device-frame';
import { ptPerMm } from '../../../ui/devices/device-specs';

const BACKGROUNDS = [
  { id: 'transparent', label: 'Transparent', value: undefined },
  { id: 'dark', label: 'Dark', value: '#101013' },
  { id: 'light', label: 'Light', value: '#f4f4f1' },
  { id: 'lime', label: 'Lime', value: '#ccff00' },
] as const;

const CHECKER = 'repeating-conic-gradient(#8884 0% 25%, transparent 0% 50%) 50% / 18px 18px';
const btn = 'rounded-full border px-2.5 py-1 text-[12px] ';
const on = 'border-transparent bg-accent text-on-accent';
const off = 'border-border text-text-secondary hover:text-text-primary';

export default function Preview() {
  const [device, setDevice] = useState<DeviceId>('iphone-17-pro');
  const [finish, setFinish] = useState(0);
  const [inner, setInner] = useState<ScreenImage>({ fit: 'cover', x: 50, y: 50, zoom: 1 });
  const [outer, setOuter] = useState<ScreenImage>({ fit: 'cover', x: 50, y: 50, zoom: 1 });
  const [bg, setBg] = useState<(typeof BACKGROUNDS)[number]['id']>('transparent');
  const [open, setOpen] = useState(1);
  const [float, setFloat] = useState(false);
  const [tilt, setTilt] = useState(false);
  const [replay, setReplay] = useState(0);
  const [busy, setBusy] = useState(false);
  const svg = useRef<SVGSVGElement | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const spec = DEVICES[device];
  const bgValue = BACKGROUNDS.find((b) => b.id === bg)?.value;
  const showingOuter = spec.kind === 'duo' && open < 0.5;
  const current = showingOuter ? outer : inner;
  const setCurrent = showingOuter ? setOuter : setInner;
  const width = spec.kind === 'laptop' ? 560 : spec.kind === 'duo' ? 520 : 250;

  const choose = (d: DeviceId) => { setDevice(d); setFinish(0); setOpen(1); };
  const upload = (f?: File) => {
    if (!f || !f.type.startsWith('image/')) return;
    const r = new FileReader();
    r.onload = () => setCurrent({ ...current, src: String(r.result), x: 50, y: 50, zoom: 1 });
    r.readAsDataURL(f);
  };
  const download = async () => {
    if (!svg.current) return;
    setBusy(true);
    try {
      const blob = await exportDevicePng(svg.current, { scale: 3, background: bgValue });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = device + '-mockup.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } finally { setBusy(false); }
  };

  const mm = spec.kind === 'duo' ? `open ${spec.open.w} x ${spec.open.h} x ${spec.open.d} mm, closed ${spec.closed.w} x ${spec.closed.h} x ${spec.closed.d} mm` : spec.kind === 'laptop' ? `${spec.mm.w} x ${spec.mm.d} x ${spec.mm.h} mm` : `${spec.mm.h} x ${spec.mm.w} x ${spec.mm.d} mm`;
  const display = spec.kind === 'duo' ? `inner ${spec.inner.pxW} x ${spec.inner.pxH} px at ${spec.inner.ppi} ppi, outer ${spec.outer.pxW} x ${spec.outer.pxH} px at ${spec.outer.ppi} ppi` : `${spec.px.w} x ${spec.px.h} px at ${spec.ppi} ppi`;
  const points = spec.kind === 'duo' ? `inner ${spec.inner.ptW} x ${spec.inner.ptH}, outer ${spec.outer.ptW} x ${spec.outer.ptH}` : `${spec.pt.w} x ${spec.pt.h}`;
  const bezel = spec.kind === 'phone' ? `${((spec.mm.w * ptPerMm(spec) - spec.pt.w) / 2 / ptPerMm(spec)).toFixed(1)} mm each side` : spec.kind === 'laptop' ? `top ${spec.bezelMm.top} mm, chin ${spec.bezelMm.chin} mm` : '3.4 mm';

  return (
    <div className="flex w-full flex-col items-center gap-5 py-2">
      <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Device">
        {DEVICE_IDS.map((d) => <button key={d} type="button" onClick={() => choose(d)} aria-pressed={d === device} className={btn + (d === device ? on : off)}>{DEVICES[d].label}</button>)}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[12px] text-text-secondary">
        <div className="flex items-center gap-2" role="group" aria-label="Finish">
          {spec.finishes.map((f, i) => (
            <button key={f.name} type="button" aria-label={f.name} title={f.name} aria-pressed={i === finish} onClick={() => setFinish(i)} style={{ background: f.frame }} className={'size-6 rounded-full border-2 ' + (i === finish ? 'border-accent' : 'border-border')} />
          ))}
          <span className="ml-1">{spec.finishes[finish]?.name}</span>
        </div>
        <div className="flex items-center gap-1.5" role="group" aria-label="Background">
          {BACKGROUNDS.map((b) => <button key={b.id} type="button" onClick={() => setBg(b.id)} aria-pressed={b.id === bg} className={btn + (b.id === bg ? on : off)}>{b.label}</button>)}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 text-[12px]">
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
        <button type="button" onClick={() => file.current?.click()} className={btn + on}>{current.src ? 'Replace screen image' : 'Upload screen image'}</button>
        <button type="button" disabled={!current.src} onClick={() => setCurrent({ ...current, x: 50, y: 50, zoom: 1 })} className={btn + off + ' disabled:opacity-40'}>Reset position</button>
        <button type="button" disabled={!current.src} onClick={() => setCurrent({ ...current, src: undefined })} className={btn + off + ' disabled:opacity-40'}>Clear screen</button>
        <span className="inline-flex overflow-hidden rounded-full border border-border" role="group" aria-label="Fit">
          {(['cover', 'contain'] as const).map((m) => <button key={m} type="button" onClick={() => setCurrent({ ...current, fit: m })} aria-pressed={current.fit === m} className={'px-2.5 py-1 ' + (current.fit === m ? 'bg-accent text-on-accent' : 'text-text-secondary')}>{m === 'cover' ? 'Cover' : 'Contain'}</button>)}
        </span>
        <label className="flex items-center gap-1.5 text-text-secondary">Zoom
          <input type="range" min="1" max="3" step="0.05" value={current.zoom ?? 1} onChange={(e) => setCurrent({ ...current, zoom: Number(e.target.value) })} disabled={!current.src} className="w-24" />
        </label>
        <button type="button" disabled={busy || spec.kind === 'duo'} onClick={download} title={spec.kind === 'duo' ? 'The Duo is built from CSS 3D, so PNG export is not available for it yet' : 'Download a PNG at 3x'} className={btn + off + ' disabled:opacity-40'}>{busy ? 'Exporting' : 'Export PNG'}</button>
      </div>
      {current.src && <p className="-mt-2 text-[12px] text-text-muted">Drag the image on the device to reposition it.</p>}

      {(spec.kind === 'laptop' || spec.kind === 'duo') && (
        <label className="flex items-center gap-2 text-[12px] text-text-secondary">{spec.kind === 'laptop' ? 'Lid' : 'Fold'}
          <input type="range" min="0" max="1" step="0.01" value={open} onChange={(e) => setOpen(Number(e.target.value))} className="w-48" />
          <button type="button" onClick={() => setOpen(open > 0.5 ? 0 : 1)} className={btn + off}>{open > 0.5 ? 'Close' : 'Open'}</button>
        </label>
      )}
      <div className="flex flex-wrap items-center justify-center gap-2 text-[12px]">
        <button type="button" onClick={() => setReplay((n) => n + 1)} className={btn + off}>Replay entrance</button>
        <button type="button" aria-pressed={float} onClick={() => setFloat(!float)} className={btn + (float ? on : off)}>Float</button>
        <button type="button" aria-pressed={tilt} onClick={() => setTilt(!tilt)} className={btn + (tilt ? on : off)}>Tilt with pointer</button>
      </div>

      <div className="flex min-h-[460px] w-full items-center justify-center overflow-hidden rounded-xl py-6" style={bg === 'transparent' ? { background: CHECKER } : { background: bgValue }}>
        <DeviceFrame key={device + replay} device={device} finish={finish} width={width} svgRef={svg} open={open}
          screen={inner} onScreenChange={setInner} outerScreen={outer}
          motion={{ entrance: replay > 0, float, tilt, duration: 0.8 }} />
      </div>

      <dl className="grid w-full max-w-[760px] grid-cols-[130px_minmax(0,1fr)] gap-x-4 gap-y-1.5 rounded-xl border border-border p-4 text-[12.5px]">
        <dt className="text-text-muted">Device</dt><dd>{spec.label}, {spec.year}</dd>
        <dt className="text-text-muted">Body</dt><dd>{mm}</dd>
        <dt className="text-text-muted">Display</dt><dd>{display}</dd>
        <dt className="text-text-muted">Screen in points</dt><dd>{points}. Content you insert is laid out at this size.</dd>
        <dt className="text-text-muted">Bezel</dt><dd>{bezel} (derived from body and display size)</dd>
        <dt className="text-text-muted">Source</dt><dd className="break-all"><a href={spec.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{spec.source}</a></dd>
        <dt className="text-text-muted">Confidence</dt><dd className="text-text-secondary">{spec.confidence}</dd>
      </dl>
      <p className="max-w-[760px] text-center text-[11.5px] text-text-muted">Unofficial mockups drawn from scratch and not endorsed by Apple. Apple, iPhone and MacBook are trademarks of Apple Inc.</p>
    </div>
  );
}
