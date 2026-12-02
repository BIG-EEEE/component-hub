'use client';
import { UploadFiles } from '../../../ui/upload-files/upload-files';

const MB = 1024 * 1024;

// A trial: files added here stay in the browser and are never sent anywhere.
export default function Preview() {
  return (
    <div className="grid w-full place-items-center rounded-2xl bg-[#e2e2e2] px-4 py-10 dark:bg-[#0b0b0e]">
      <UploadFiles initialFiles={[{ name: '3rd Quarter Plan.pdf', size: 16 * MB, kind: 'pdf' }, { name: 'Meeting Note.word', size: 20 * MB, kind: 'word' }]} />
    </div>
  );
}
