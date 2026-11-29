import React, { useState, useRef } from 'react';
import { Play, RotateCw, Sparkles, Check, Cpu, Layers, MoveDown, MoveUp, ArrowRight } from 'lucide-react';
import { cn } from '../../../lib/utils';
import {
  AIResponse,
  AIResponseHeader,
  AIResponseContent,
  AIResponseSources,
  AIResponseToolsSummary,
  AIResponseActions,
  type AIResponseStatus,
} from '../../ui/AIResponse';
import {
  AdvancedDataTable,
  type ColumnDef,
} from '../../ui/AdvancedDataTable';

// Trimmed from easyui's NewComponentsShowcase.tsx: only the AI Response and Advanced Data Table live showcases (lines 63 to 503), unchanged.


const SAMPLE_RESPONSE_MARKDOWN = `# Component Analysis & Optimization

Based on the verified codebase audit, here is the recommended architecture for **EasyUI** motion integration:

> All spring transitions must be imported directly from the unified motion tokens file to maintain 60fps hardware acceleration and physical consistency.

### Implementation Example

\`\`\`typescript
import { motionTransitions } from '@/lib/motion-tokens';

export const cardAnimation = {
  whileHover: { scale: 1.02, y: -2 },
  transition: motionTransitions.springSnappy,
};
\`\`\`

### Verification Checklist
- Respects \`prefers-reduced-motion\` media queries.
- Utilizes CSS variables for zero-flash dark and light theme switching.
- Standardized accessible focus-visible rings with 2px offset.

Feel free to request a custom benchmark or bundle size breakdown.`;

export const AIResponseLiveShowcase: React.FC = () => {
  const [status, setStatus] = useState<AIResponseStatus>('complete');
  const [modelName] = useState('Claude 3.7 Sonnet');
  const [content, setContent] = useState(SAMPLE_RESPONSE_MARKDOWN);
  const [showSources] = useState(true);

  const simulateStream = () => {
    setStatus('generating');
    setContent('');
    setTimeout(() => {
      setStatus('streaming');
      let currentLength = 0;
      const fullText = SAMPLE_RESPONSE_MARKDOWN;
      const interval = setInterval(() => {
        currentLength += 28;
        if (currentLength >= fullText.length) {
          setContent(fullText);
          setStatus('complete');
          clearInterval(interval);
        } else {
          setContent(fullText.slice(0, currentLength));
        }
      }, 50);
    }, 600);
  };

  const sampleSources = [
    {
      id: 1,
      title: 'EasyUI Motion System Documentation',
      url: 'https://github.com/Surajmaurya1/easyui',
      snippet: 'Specifications for springSnappy, springGentle, and hardware-accelerated physics.',
      sourceType: 'doc',
    },
    {
      id: 2,
      title: 'tokens.css — Color Token Architecture',
      url: 'https://github.com/Surajmaurya1/easyui',
      snippet: 'Theme-agnostic CSS variables: --bg, --surface, --border, --text-primary.',
      sourceType: 'github',
    },
    {
      id: 3,
      title: 'W3C Web Content Accessibility Guidelines (WCAG 2.2)',
      url: 'https://www.w3.org/WAI/standards-guidelines/wcag/',
      snippet: 'Focus visible criteria, color contrast ratios, and reduced motion guidance.',
      sourceType: 'web',
    },
  ];

  return (
    <div
      style={{ fontFamily: "var(--font-sans, 'Geist', sans-serif)" }}
      className="w-full max-w-2xl mx-auto flex flex-col gap-4 sm:gap-6 py-2 sm:py-6 font-sans"
    >
      {/* Interactive Control Deck */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl border border-border/60 bg-surface/40 text-xs font-sans">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground font-normal">State:</span>
          {(['complete', 'streaming', 'generating', 'error'] as AIResponseStatus[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                if (s === 'streaming') simulateStream();
                else {
                  setStatus(s);
                  if (s === 'complete') setContent(SAMPLE_RESPONSE_MARKDOWN);
                  if (s === 'error') setContent('Rate limit exceeded: Please wait 12s before re-requesting.');
                }
              }}
              className={cn(
                'px-2.5 py-1 rounded-md text-xs font-normal transition-colors cursor-pointer capitalize',
                status === s
                  ? 'bg-foreground text-background font-medium'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover'
              )}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={simulateStream}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/70 hover:bg-surface-hover text-foreground text-xs font-medium transition-colors cursor-pointer"
          >
            <RotateCw className="w-3 h-3" />
            <span>Simulate Stream</span>
          </button>
        </div>
      </div>

      {/* AI Response Card */}
      <AIResponse
        status={status}
        content={content}
        modelName={modelName}
        sources={showSources ? sampleSources : []}
        onRegenerate={simulateStream}
      >
        <AIResponseHeader modelBadge={modelName} timestamp="Just now" />
        <AIResponseToolsSummary
          toolCount={3}
          tools={[
            { name: 'read_codebase_tokens', duration: '42ms' },
            { name: 'verify_wcag_contrast', duration: '88ms' },
            { name: 'generate_motion_spec', duration: '120ms' },
          ]}
        />
        <AIResponseContent />
        {showSources && <AIResponseSources sources={sampleSources} defaultExpanded={true} />}
        <AIResponseActions />
      </AIResponse>
    </div>
  );
};

// =============================================================================
// 2. ADVANCED DATA TABLE LIVE SHOWCASE
// =============================================================================

interface ComponentRecord {
  id: string;
  name: string;
  category: 'Motion' | 'AI' | 'Interactive' | 'Form' | 'Layout';
  status: 'Stable' | 'New' | 'Beta';
  downloads: string;
  bundleSize: string;
  rating: number;
  author: string;
  dependencies: string[];
}

const SAMPLE_COMPONENTS_DATA: ComponentRecord[] = [
  {
    id: 'comp_01',
    name: 'AI Response',
    category: 'AI',
    status: 'New',
    downloads: '14,280',
    bundleSize: '3.4 KB',
    rating: 4.9,
    author: 'EasyUI Core',
    dependencies: ['framer-motion', 'lucide-react'],
  },
  {
    id: 'comp_02',
    name: 'Advanced Data Table',
    category: 'Interactive',
    status: 'New',
    downloads: '18,920',
    bundleSize: '4.8 KB',
    rating: 5.0,
    author: 'EasyUI Core',
    dependencies: ['framer-motion', 'lucide-react'],
  },
  {
    id: 'comp_03',
    name: 'Chat',
    category: 'AI',
    status: 'New',
    downloads: '12,450',
    bundleSize: '4.1 KB',
    rating: 4.9,
    author: 'EasyUI Core',
    dependencies: ['framer-motion', 'lucide-react'],
  },
  {
    id: 'comp_04',
    name: 'AI Agent Activity',
    category: 'AI',
    status: 'New',
    downloads: '9,830',
    bundleSize: '3.1 KB',
    rating: 4.8,
    author: 'EasyUI Core',
    dependencies: ['framer-motion', 'lucide-react'],
  },
  {
    id: 'comp_05',
    name: 'Magnetic Button',
    category: 'Motion',
    status: 'Stable',
    downloads: '42,100',
    bundleSize: '1.8 KB',
    rating: 4.9,
    author: 'Design Systems Lab',
    dependencies: ['framer-motion'],
  },
  {
    id: 'comp_06',
    name: 'Spotlight Card',
    category: 'Motion',
    status: 'Stable',
    downloads: '38,400',
    bundleSize: '1.5 KB',
    rating: 4.8,
    author: 'Design Systems Lab',
    dependencies: ['framer-motion'],
  },
  {
    id: 'comp_07',
    name: 'Morphing Dialog',
    category: 'Interactive',
    status: 'Stable',
    downloads: '29,300',
    bundleSize: '2.6 KB',
    rating: 4.9,
    author: 'EasyUI Core',
    dependencies: ['framer-motion', 'lucide-react'],
  },
  {
    id: 'comp_08',
    name: 'Interactive Timeline',
    category: 'Interactive',
    status: 'Stable',
    downloads: '24,100',
    bundleSize: '3.8 KB',
    rating: 4.7,
    author: 'DevOps Tooling',
    dependencies: ['framer-motion', 'lucide-react'],
  },
  {
    id: 'comp_09',
    name: 'Animated Tabs',
    category: 'Layout',
    status: 'Stable',
    downloads: '51,200',
    bundleSize: '1.4 KB',
    rating: 5.0,
    author: 'EasyUI Core',
    dependencies: ['framer-motion'],
  },
  {
    id: 'comp_10',
    name: 'Notification Stack',
    category: 'Interactive',
    status: 'Stable',
    downloads: '31,800',
    bundleSize: '2.9 KB',
    rating: 4.8,
    author: 'Design Systems Lab',
    dependencies: ['framer-motion', 'lucide-react'],
  },
  {
    id: 'comp_11',
    name: 'Floating Action Dock',
    category: 'Layout',
    status: 'Stable',
    downloads: '22,400',
    bundleSize: '2.2 KB',
    rating: 4.7,
    author: 'Apple HIG Concepts',
    dependencies: ['framer-motion'],
  },
  {
    id: 'comp_12',
    name: 'Origin Dropdown',
    category: 'Form',
    status: 'Beta',
    downloads: '16,700',
    bundleSize: '2.5 KB',
    rating: 4.6,
    author: 'Form Primitives',
    dependencies: ['framer-motion', 'lucide-react'],
  },
];

export const AdvancedDataTableLiveShowcase: React.FC = () => {
  const [data, setData] = useState<ComponentRecord[]>(SAMPLE_COMPONENTS_DATA);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const columns: ColumnDef<ComponentRecord>[] = [
    {
      id: 'name',
      header: 'Component',
      accessorKey: 'name',
      sortable: true,
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <span className="font-medium text-foreground">{row.name}</span>
          {row.status === 'New' && (
            <span className="px-2 py-0.5 text-[11px] rounded-full bg-surface-raised/60 text-muted-foreground border border-border/50 font-normal">
              New
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      accessorKey: 'category',
      sortable: true,
      filterable: true,
      filterOptions: [
        { label: 'Motion', value: 'Motion' },
        { label: 'AI', value: 'AI' },
        { label: 'Interactive', value: 'Interactive' },
        { label: 'Layout', value: 'Layout' },
        { label: 'Form', value: 'Form' },
      ],
      cell: ({ value }) => (
        <span className="text-muted-foreground font-normal">
          {value}
        </span>
      ),
    },
    {
      id: 'downloads',
      header: 'Weekly Installs',
      accessorKey: 'downloads',
      sortable: true,
      align: 'right',
      cell: ({ value }) => <span className="tabular-nums text-foreground/85 font-normal">{value}</span>,
    },
    {
      id: 'bundleSize',
      header: 'Gzip Size',
      accessorKey: 'bundleSize',
      sortable: true,
      align: 'right',
      cell: ({ value }) => <span className="tabular-nums text-muted-foreground font-normal">{value}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      accessorKey: 'status',
      sortable: true,
      filterable: true,
      filterOptions: [
        { label: 'Stable', value: 'Stable' },
        { label: 'New', value: 'New' },
        { label: 'Beta', value: 'Beta' },
      ],
      cell: ({ value }) => {
        const isStable = value === 'Stable';
        const isNew = value === 'New';
        return (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground font-normal">
            <span
              className={cn(
                'w-1.5 h-1.5 rounded-full',
                isStable ? 'bg-emerald-500' : isNew ? 'bg-foreground' : 'bg-amber-500'
              )}
            />
            {value}
          </span>
        );
      },
    },
  ];

  const handleBulkDelete = (ids: string[]) => {
    setData((prev) => prev.filter((item) => !ids.includes(item.id)));
    setActionMessage(`Removed ${ids.length} selected record(s) from table.`);
    setTimeout(() => setActionMessage(null), 3000);
  };

  const handleBulkExport = (ids: string[]) => {
    const selected = data.filter((d) => ids.includes(d.id));
    setActionMessage(`Exported ${selected.length} records as JSON payload.`);
    setTimeout(() => setActionMessage(null), 3000);
  };

  return (
    <div
      style={{ fontFamily: "var(--font-sans, 'Geist', sans-serif)" }}
      className="w-full max-w-4xl mx-auto space-y-3 sm:space-y-4 py-2 sm:py-6 font-sans"
    >
      {actionMessage && (
        <div className="p-3 rounded-lg border border-border/60 bg-surface/50 text-xs text-foreground flex items-center gap-2 font-sans">
          <Check className="w-3.5 h-3.5 text-emerald-500" />
          <span>{actionMessage}</span>
        </div>
      )}

      <AdvancedDataTable
        title="Component Registry"
        data={data}
        columns={columns}
        defaultPageSize={5}
        onBulkDelete={handleBulkDelete}
        onBulkExport={handleBulkExport}
        renderSubComponent={(row) => (
          <div className="p-4 rounded-xl border border-border/50 bg-surface-raised/20 space-y-3 text-xs font-sans">
            <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
              <span className="font-medium text-foreground">
                {row.name} Specifications
              </span>
              <span className="text-xs text-muted-foreground font-normal">Author: {row.author}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-lg bg-surface/40 border border-border/40">
                <div className="text-xs text-muted-foreground font-normal">Tree-shake efficiency</div>
                <div className="text-sm font-medium text-foreground tabular-nums mt-1">99.4%</div>
              </div>
              <div className="p-3 rounded-lg bg-surface/40 border border-border/40">
                <div className="text-xs text-muted-foreground font-normal">Dependencies</div>
                <div className="text-xs text-foreground/80 mt-1 truncate">
                  {row.dependencies.join(', ')}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-surface/40 border border-border/40">
                <div className="text-xs text-muted-foreground font-normal">Verification</div>
                <div className="text-sm font-medium text-foreground mt-1">100% Verified</div>
              </div>
            </div>
          </div>
        )}
      />
    </div>
  );
};
