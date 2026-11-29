import fs from 'node:fs';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { site } from '@/site.config';

// The link-preview image shown when the site is shared (WhatsApp, LinkedIn, X, Slack, iMessage). Built once at build time.
export const alt = `${site.name}: websites, apps and software, plus a curated component library`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const img = (name: string, type: 'png' | 'jpeg') => `data:image/${type};base64,${fs.readFileSync(path.join(process.cwd(), 'public', 'og', name)).toString('base64')}`;

export default function Image() {
  const mark = img('mark.png', 'png');
  const people = [img('emmanuel.jpg', 'jpeg'), img('prince.jpg', 'jpeg')];
  const AVATAR = 108;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', background: '#0A0A0B', color: '#F4F4F5' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mark} width={48} height={48} alt="" />
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>{site.name}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', fontSize: 66, fontWeight: 700, letterSpacing: -2.4, lineHeight: 1.06, maxWidth: 1040 }}>
            <span>We build websites, web apps, mobile apps, CRMs, HRMS and dashboards.</span>
          </div>
          <div style={{ display: 'flex', marginTop: 26, fontSize: 31, lineHeight: 1.35, color: '#A1A1AA', maxWidth: 980 }}>
            <span>Plus a curated library of components, so your product never looks AI-generated.</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex' }}>
              {people.map((src, i) => (
                <div key={i} style={{ display: 'flex', width: AVATAR, height: AVATAR, borderRadius: AVATAR, border: '5px solid #0A0A0B', boxShadow: '0 0 0 3px #D5F36B', overflow: 'hidden', marginLeft: i ? -30 : 0 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} width={AVATAR - 10} height={AVATAR - 10} alt="" style={{ objectFit: 'cover' }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 26 }}>
              <div style={{ fontSize: 30, fontWeight: 700 }}>Emmanuel &amp; Prince</div>
              <div style={{ fontSize: 24, color: '#A1A1AA', marginTop: 2 }}>Co-founders</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', height: 56, padding: '0 26px', borderRadius: 28, background: '#D5F36B', color: '#0A0A0B', fontSize: 26, fontWeight: 700 }}>{site.url.replace(/^https?:\/\//, '')}</div>
        </div>
      </div>
    ),
    size,
  );
}
