import path from 'node:path';

/** Folder holding the ported easyui sources. The app runs from apps/hub, so the package is two levels up. */
export const easyuiRoot = () => path.resolve(process.cwd(), '..', '..', 'packages', 'registry', 'src', 'easyui');

/** Folder holding the sources of one catalog source (easyui, motion, ...). */
export const sourceRoot = (source: string) => path.resolve(process.cwd(), '..', '..', 'packages', 'registry', 'src', source);
