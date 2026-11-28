import { AnimatedTabs } from '../../../ui/AnimatedTabs';
import type { ComponentPreviewProps } from '../types';

export default function Preview({ isHovered = false }: ComponentPreviewProps) {
  const hovered = isHovered;
  return (
          <div className="h-52 flex items-center justify-center p-4">
            <AnimatedTabs
              tabs={[
                { id: 'tab1', label: 'Code', content: <div className="text-xs text-[#6B6B6B]"><span className="inline-flex items-center gap-1.5"><span className="grid h-4 w-4 place-items-center rounded-[5px]" style={{ background: '#61DAFB' }}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/tech/react-dark.svg" alt="" width={10} height={10} className="h-2.5 w-2.5" /></span>React 18 JSX</span></div> },
                { id: 'tab2', label: 'Styles', content: <div className="text-xs text-[#6B6B6B]"><span className="inline-flex items-center gap-1.5"><span className="grid h-4 w-4 place-items-center rounded-[5px]" style={{ background: '#06B6D4' }}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/tech/tailwindcss.svg" alt="" width={10} height={10} className="h-2.5 w-2.5" /></span>Tailwind v3</span></div> },
              ]}
              defaultTab={hovered ? 'tab2' : 'tab1'}
            />
          </div>
        );
}
