// hand-written demo (the upstream demo needs shadcn button, separator and tooltip, which this project does not use)
'use client';
import { Home, Layers, Search, Settings } from 'lucide-react';
import { Dock, DockIcon } from '../../../ui/dock';

export default function DockDemo() {
  const icons = [Home, Search, Layers, Settings];
  return (
    <Dock direction="middle">
      {icons.map((Icon, i) => (
        <DockIcon key={i}>
          <Icon className="size-5 text-text-primary" />
        </DockIcon>
      ))}
    </Dock>
  );
}
