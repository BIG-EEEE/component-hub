'use client';
import { useState } from 'react';
import { CountryPicker, type Country } from '../../../ui/country-picker/country-picker';

// The hub serves its own copies of the flags (public/flags), so the preview never calls a flag CDN.
const flag = (code: string) => '/flags/' + code.toLowerCase() + '.webp';

export default function Preview() {
  const [picked, setPicked] = useState<Country | null>(null);
  return (
    <div className="flex min-h-[320px] w-full flex-col items-center justify-center gap-5 p-6 text-center">
      <CountryPicker flagSrc={flag} onChange={setPicked} />
      <p className="max-w-[34ch] text-[13px] leading-relaxed text-text-muted">
        {picked ? <>Selected: <span className="text-text-primary">{picked.name}</span> ({picked.code})</> : 'Open the picker, bring a country onto the pointer and hold it for a second and a half.'}
      </p>
    </div>
  );
}
