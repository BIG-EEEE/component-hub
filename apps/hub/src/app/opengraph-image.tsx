import { ImageResponse } from 'next/og';
import { catalog } from '@hub/registry';
import { site } from '@/site.config';

export const alt = site.name;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: '#0B0B0C', color: '#F4F4F5' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 30, fontWeight: 600 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: '#F4F4F5' }} />
          {site.name}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05, maxWidth: 940 }}>Build better interfaces, faster.</div>
          <div style={{ display: 'flex', fontSize: 30, color: '#8B8B93' }}>{`${catalog.length} live components, with an MCP server for your coding agent.`}</div>
        </div>
      </div>
    ),
    size,
  );
}
