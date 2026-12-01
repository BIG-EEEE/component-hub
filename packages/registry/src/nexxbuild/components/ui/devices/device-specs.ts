/**
 * Hardware specification sheet for the NexxBuild device mockups.
 *
 * Every number marked "Apple" comes from Apple's own tech-specs page (the URL is in `source`).
 * Numbers marked "derived" are computed from those figures, and numbers marked "reference" are measured from
 * public reference images because Apple does not publish them (display corner radius, cutout size, button positions).
 * Nothing here is an official Apple drawing. Apple, iPhone and MacBook are trademarks of Apple Inc.; these mockups are
 * unofficial, drawn from scratch as vectors, and are not endorsed by Apple.
 *
 * Geometry is computed, not hand-tuned:
 *   pt-per-mm = screenWidthPt / (nativeWidthPx / ppi * 25.4)
 *   body size = physical mm * pt-per-mm        (Apple, derived)
 *   bezel     = (body - display) / 2           (derived)
 */
export type DeviceId =
  | 'iphone-11' | 'iphone-12' | 'iphone-13' | 'iphone-14' | 'iphone-14-pro' | 'iphone-15' | 'iphone-15-pro'
  | 'iphone-16' | 'iphone-16-pro' | 'iphone-17' | 'iphone-17-pro' | 'iphone-17-pro-max' | 'iphone-air'
  | 'iphone-duo' | 'macbook-air-13' | 'macbook-pro-14' | 'macbook-pro-16';

export type Finish = { name: string; frame: string; edge: string };

export type PhoneSpec = {
  kind: 'phone';
  label: string; year: number;
  /** Physical body, millimetres. Apple. */
  mm: { h: number; w: number; d: number };
  /** Native display resolution and density. Apple. */
  px: { w: number; h: number }; ppi: number;
  /** Logical screen size in points (px / scale). Derived; Apple does not publish a points table on the pages read. */
  pt: { w: number; h: number }; scale: 2 | 3;
  /** Display corner radius in points. Reference (Apple does not publish it). */
  cornerPt: number;
  cutout: { type: 'notch'; w: number; h: number } | { type: 'island'; w: number; h: number; top: number };
  /** Side hardware. */
  hw: { mute: 'switch' | 'action'; cameraControl: boolean };
  finishes: Finish[];
  source: string;
  confidence: string;
};

export type DuoSpec = {
  kind: 'duo';
  label: string; year: number;
  /** Open: 6.48 x 4.64 x 0.21 in. Closed: 3.31 x 4.64 x 0.44 in. Apple (converted). */
  open: { w: number; h: number; d: number }; closed: { w: number; h: number; d: number };
  /** Inner display 7.6 in, 2670 x 1878 @ 430 ppi when open (Apple lists it as 1878 x 2670; orientation derived from the open body size). */
  inner: { pxW: number; pxH: number; ppi: number; ptW: number; ptH: number };
  /** Outer display 5.4 in, 1398 x 2034 @ 460 ppi. Apple. */
  outer: { pxW: number; pxH: number; ppi: number; ptW: number; ptH: number };
  scale: 3;
  cornerPt: number;
  finishes: Finish[];
  source: string;
  confidence: string;
};

export type LaptopSpec = {
  kind: 'laptop';
  label: string; year: number;
  /** Width, depth, closed thickness in mm. Apple (converted from inches/cm). */
  mm: { w: number; d: number; h: number };
  px: { w: number; h: number }; ppi: number;
  /** Default scaled ("looks like") resolution. Not published by Apple; the commonly used default for this panel. */
  pt: { w: number; h: number };
  /** Lid bezels in mm: top and chin. Reference (Apple does not publish them). */
  bezelMm: { top: number; chin: number };
  keys: number;            // 78 (ANSI)
  speakerGrilles: boolean; // Pro models have grilles either side of the keys
  finishes: Finish[];
  source: string;
  confidence: string;
};

export type DeviceSpec = PhoneSpec | DuoSpec | LaptopSpec;

const ISLAND = { type: 'island', w: 124, h: 36, top: 11 } as const;
const NOTCH_WIDE = { type: 'notch', w: 209, h: 30 } as const;
const NOTCH = { type: 'notch', w: 162, h: 33 } as const;
const APPLE = 'https://support.apple.com/';
const REF = 'Dimensions, pixels and ppi: Apple tech specs. Points: derived (px / scale). Corner radius, cutout size and button placement: reference-derived, plus or minus 2 pt.';

export const DEVICES: Record<DeviceId, DeviceSpec> = {
  'iphone-11': { kind: 'phone', label: 'iPhone 11', year: 2019, mm: { h: 150.9, w: 75.7, d: 8.3 }, px: { w: 828, h: 1792 }, ppi: 326, pt: { w: 414, h: 896 }, scale: 2, cornerPt: 41.5, cutout: NOTCH_WIDE, hw: { mute: 'switch', cameraControl: false },
    finishes: [{ name: 'Black', frame: '#2b2c2e', edge: '#4a4b4e' }, { name: 'White', frame: '#e9e7e1', edge: '#f7f6f2' }, { name: 'Green', frame: '#a9d4bf', edge: '#cdebdc' }, { name: 'Yellow', frame: '#efd66b', edge: '#f8e9a0' }, { name: 'Purple', frame: '#bdb2d1', edge: '#dcd4ea' }, { name: 'Red', frame: '#a30d29', edge: '#c9314a' }],
    source: APPLE + 'kb/SP804', confidence: REF },
  'iphone-12': { kind: 'phone', label: 'iPhone 12', year: 2020, mm: { h: 146.7, w: 71.5, d: 7.4 }, px: { w: 1170, h: 2532 }, ppi: 460, pt: { w: 390, h: 844 }, scale: 3, cornerPt: 47.33, cutout: NOTCH_WIDE, hw: { mute: 'switch', cameraControl: false },
    finishes: [{ name: 'Black', frame: '#2a2b2d', edge: '#505154' }, { name: 'White', frame: '#e8e8e6', edge: '#fafaf8' }, { name: 'Blue', frame: '#3d6890', edge: '#6e98bf' }, { name: 'Green', frame: '#a8cdb8', edge: '#cbe6d6' }, { name: 'Purple', frame: '#c4b6d9', edge: '#e0d6ee' }, { name: 'Red', frame: '#b2102b', edge: '#d8394f' }],
    source: APPLE + 'kb/SP830', confidence: REF },
  'iphone-13': { kind: 'phone', label: 'iPhone 13', year: 2021, mm: { h: 146.7, w: 71.5, d: 7.65 }, px: { w: 1170, h: 2532 }, ppi: 460, pt: { w: 390, h: 844 }, scale: 3, cornerPt: 47.33, cutout: NOTCH, hw: { mute: 'switch', cameraControl: false },
    finishes: [{ name: 'Midnight', frame: '#2c2f35', edge: '#555961' }, { name: 'Starlight', frame: '#e6dccd', edge: '#f4ecdf' }, { name: 'Blue', frame: '#7f9fb8', edge: '#a9c3d8' }, { name: 'Pink', frame: '#efc4c3', edge: '#f8dddc' }, { name: 'Green', frame: '#4f6b56', edge: '#7e9a85' }, { name: 'Red', frame: '#b2102b', edge: '#d8394f' }],
    source: APPLE + 'kb/SP851', confidence: REF },
  'iphone-14': { kind: 'phone', label: 'iPhone 14', year: 2022, mm: { h: 146.7, w: 71.5, d: 7.8 }, px: { w: 1170, h: 2532 }, ppi: 460, pt: { w: 390, h: 844 }, scale: 3, cornerPt: 47.33, cutout: NOTCH, hw: { mute: 'switch', cameraControl: false },
    finishes: [{ name: 'Midnight', frame: '#2c2f35', edge: '#555961' }, { name: 'Starlight', frame: '#e6dccd', edge: '#f4ecdf' }, { name: 'Blue', frame: '#9db8cf', edge: '#c1d4e4' }, { name: 'Purple', frame: '#cbc2d9', edge: '#e4ddf0' }, { name: 'Yellow', frame: '#efe1a0', edge: '#f8eec2' }, { name: 'Red', frame: '#b2102b', edge: '#d8394f' }],
    source: APPLE + 'kb/SP873', confidence: REF + ' Apple does not mention the notch on this page.' },
  'iphone-14-pro': { kind: 'phone', label: 'iPhone 14 Pro', year: 2022, mm: { h: 147.5, w: 71.5, d: 7.85 }, px: { w: 1179, h: 2556 }, ppi: 460, pt: { w: 393, h: 852 }, scale: 3, cornerPt: 55, cutout: ISLAND, hw: { mute: 'switch', cameraControl: false },
    finishes: [{ name: 'Space Black', frame: '#34343a', edge: '#6d6d74' }, { name: 'Silver', frame: '#dcdcd9', edge: '#f2f2ef' }, { name: 'Gold', frame: '#d9c6a3', edge: '#efe2c6' }, { name: 'Deep Purple', frame: '#4f4559', edge: '#7d7089' }],
    source: APPLE + 'en-us/111849', confidence: REF },
  'iphone-15': { kind: 'phone', label: 'iPhone 15', year: 2023, mm: { h: 147.6, w: 71.6, d: 7.8 }, px: { w: 1179, h: 2556 }, ppi: 460, pt: { w: 393, h: 852 }, scale: 3, cornerPt: 55, cutout: ISLAND, hw: { mute: 'switch', cameraControl: false },
    finishes: [{ name: 'Black', frame: '#3b3c3e', edge: '#6b6c70' }, { name: 'Blue', frame: '#c3d0da', edge: '#e0e8ee' }, { name: 'Green', frame: '#c4d3bf', edge: '#dfead9' }, { name: 'Yellow', frame: '#ecdfa8', edge: '#f6efca' }, { name: 'Pink', frame: '#ecd1cf', edge: '#f6e4e2' }],
    source: APPLE + 'kb/SP901', confidence: REF },
  'iphone-15-pro': { kind: 'phone', label: 'iPhone 15 Pro', year: 2023, mm: { h: 146.6, w: 70.6, d: 8.25 }, px: { w: 1179, h: 2556 }, ppi: 460, pt: { w: 393, h: 852 }, scale: 3, cornerPt: 55, cutout: ISLAND, hw: { mute: 'action', cameraControl: false },
    finishes: [{ name: 'Black Titanium', frame: '#3a3a3c', edge: '#6e6e72' }, { name: 'White Titanium', frame: '#d6d4cf', edge: '#efeeea' }, { name: 'Blue Titanium', frame: '#3a4655', edge: '#66758a' }, { name: 'Natural Titanium', frame: '#b5ada1', edge: '#d5cfc5' }],
    source: APPLE + 'en-us/111829', confidence: REF },
  'iphone-16': { kind: 'phone', label: 'iPhone 16', year: 2024, mm: { h: 147.6, w: 71.6, d: 7.8 }, px: { w: 1179, h: 2556 }, ppi: 460, pt: { w: 393, h: 852 }, scale: 3, cornerPt: 55, cutout: ISLAND, hw: { mute: 'action', cameraControl: true },
    finishes: [{ name: 'Black', frame: '#3b3b3d', edge: '#6b6b6f' }, { name: 'White', frame: '#ecece8', edge: '#fafaf7' }, { name: 'Pink', frame: '#f0c3cf', edge: '#f8dce3' }, { name: 'Teal', frame: '#9cc3c2', edge: '#c3dddc' }, { name: 'Ultramarine', frame: '#7d92ec', edge: '#a9b8f5' }],
    source: APPLE + '121029', confidence: REF },
  'iphone-16-pro': { kind: 'phone', label: 'iPhone 16 Pro', year: 2024, mm: { h: 149.6, w: 71.5, d: 8.25 }, px: { w: 1206, h: 2622 }, ppi: 460, pt: { w: 402, h: 874 }, scale: 3, cornerPt: 62, cutout: ISLAND, hw: { mute: 'action', cameraControl: true },
    finishes: [{ name: 'Black Titanium', frame: '#3a3a3c', edge: '#6e6e72' }, { name: 'White Titanium', frame: '#d9d7d2', edge: '#f1f0ec' }, { name: 'Natural Titanium', frame: '#b9b1a5', edge: '#d9d3c9' }, { name: 'Desert Titanium', frame: '#c2a687', edge: '#dcc7ac' }],
    source: APPLE + '121031', confidence: REF },
  'iphone-17': { kind: 'phone', label: 'iPhone 17', year: 2025, mm: { h: 149.6, w: 71.5, d: 7.95 }, px: { w: 1206, h: 2622 }, ppi: 460, pt: { w: 402, h: 874 }, scale: 3, cornerPt: 62, cutout: ISLAND, hw: { mute: 'action', cameraControl: true },
    finishes: [{ name: 'Black', frame: '#38393b', edge: '#6a6b70' }, { name: 'White', frame: '#eeeeea', edge: '#fbfbf8' }, { name: 'Mist Blue', frame: '#aebfd3', edge: '#cfdbe8' }, { name: 'Sage', frame: '#b3c1a6', edge: '#d2dcc8' }, { name: 'Lavender', frame: '#c9bfe0', edge: '#e2dbf0' }],
    source: APPLE + '125089', confidence: REF },
  'iphone-17-pro': { kind: 'phone', label: 'iPhone 17 Pro', year: 2025, mm: { h: 150.0, w: 71.9, d: 8.75 }, px: { w: 1206, h: 2622 }, ppi: 460, pt: { w: 402, h: 874 }, scale: 3, cornerPt: 62, cutout: ISLAND, hw: { mute: 'action', cameraControl: true },
    finishes: [{ name: 'Silver', frame: '#dfe1e4', edge: '#f5f6f8' }, { name: 'Cosmic Orange', frame: '#d9702a', edge: '#ef9a5c' }, { name: 'Deep Blue', frame: '#2b3a55', edge: '#56688a' }],
    source: APPLE + '125090', confidence: REF },
  'iphone-17-pro-max': { kind: 'phone', label: 'iPhone 17 Pro Max', year: 2025, mm: { h: 163.4, w: 78.0, d: 8.75 }, px: { w: 1320, h: 2868 }, ppi: 460, pt: { w: 440, h: 956 }, scale: 3, cornerPt: 62, cutout: ISLAND, hw: { mute: 'action', cameraControl: true },
    finishes: [{ name: 'Silver', frame: '#dfe1e4', edge: '#f5f6f8' }, { name: 'Cosmic Orange', frame: '#d9702a', edge: '#ef9a5c' }, { name: 'Deep Blue', frame: '#2b3a55', edge: '#56688a' }],
    source: APPLE + '125091', confidence: REF },
  'iphone-air': { kind: 'phone', label: 'iPhone Air', year: 2025, mm: { h: 156.2, w: 74.7, d: 5.64 }, px: { w: 1260, h: 2736 }, ppi: 460, pt: { w: 420, h: 912 }, scale: 3, cornerPt: 62, cutout: ISLAND, hw: { mute: 'action', cameraControl: true },
    finishes: [{ name: 'Space Black', frame: '#2c2c2e', edge: '#5e5e62' }, { name: 'Cloud White', frame: '#eeeeec', edge: '#fafaf8' }, { name: 'Light Gold', frame: '#e3d2b1', edge: '#f1e5cb' }, { name: 'Sky Blue', frame: '#bcd2e6', edge: '#d8e6f2' }],
    source: APPLE + '125092', confidence: REF },
  'iphone-duo': { kind: 'duo', label: 'iPhone Duo', year: 2026,
    open: { w: 164.6, h: 117.9, d: 5.3 }, closed: { w: 84.1, h: 117.9, d: 11.2 },
    inner: { pxW: 2670, pxH: 1878, ppi: 430, ptW: 890, ptH: 626 }, outer: { pxW: 1398, pxH: 2034, ppi: 460, ptW: 466, ptH: 678 }, scale: 3, cornerPt: 40,
    finishes: [{ name: 'Night Sky', frame: '#1f2430', edge: '#4b5468' }, { name: 'Star White', frame: '#e8e8e3', edge: '#f8f8f4' }],
    source: APPLE + '148588',
    confidence: 'Open 6.48 x 4.64 x 0.21 in, closed 3.31 x 4.64 x 0.44 in, inner 7.6 in 2670 x 1878 at 430 ppi, outer 5.4 in 1398 x 2034 at 460 ppi: Apple. Apple lists the inner resolution as 1878 x 2670; the open body size shows it is landscape. Hinge, corner radius and camera placement: reference-derived.' },
  'macbook-air-13': { kind: 'laptop', label: 'MacBook Air 13" (M4)', year: 2025, mm: { w: 304.1, d: 215, h: 11.3 }, px: { w: 2560, h: 1664 }, ppi: 224, pt: { w: 1470, h: 956 }, bezelMm: { top: 6.4, chin: 13.5 }, keys: 78, speakerGrilles: false,
    finishes: [{ name: 'Sky Blue', frame: '#b4c9dc', edge: '#d3e1ee' }, { name: 'Silver', frame: '#d9dadd', edge: '#f1f2f4' }, { name: 'Starlight', frame: '#e4dac9', edge: '#f2ebdd' }, { name: 'Midnight', frame: '#2e3440', edge: '#58606f' }],
    source: APPLE + 'en-us/122209',
    confidence: 'Width, depth and thickness are Apple inches/cm converted to mm. The default scaled resolution is not published by Apple. Lid bezels and the keyboard layout are reference-derived.' },
  'macbook-pro-14': { kind: 'laptop', label: 'MacBook Pro 14"', year: 2026, mm: { w: 312.6, d: 221.2, h: 15.5 }, px: { w: 3024, h: 1964 }, ppi: 254, pt: { w: 1512, h: 982 }, bezelMm: { top: 5, chin: 11 }, keys: 78, speakerGrilles: true,
    finishes: [{ name: 'Space Black', frame: '#2c2d2f', edge: '#5a5b5f' }, { name: 'Silver', frame: '#d9dadc', edge: '#f1f2f4' }],
    source: 'https://www.apple.com/macbook-pro/specs/',
    confidence: 'Dimensions, resolution and ppi: Apple (inches/cm converted). The default scaled resolution is not published by Apple. Lid bezels, keyboard layout and speaker grilles are reference-derived.' },
  'macbook-pro-16': { kind: 'laptop', label: 'MacBook Pro 16"', year: 2026, mm: { w: 355.7, d: 248.1, h: 16.8 }, px: { w: 3456, h: 2234 }, ppi: 254, pt: { w: 1728, h: 1117 }, bezelMm: { top: 5, chin: 12 }, keys: 78, speakerGrilles: true,
    finishes: [{ name: 'Space Black', frame: '#2c2d2f', edge: '#5a5b5f' }, { name: 'Silver', frame: '#d9dadc', edge: '#f1f2f4' }],
    source: 'https://www.apple.com/macbook-pro/specs/',
    confidence: 'Dimensions, resolution and ppi: Apple (inches/cm converted). The default scaled resolution is not published by Apple. Lid bezels, keyboard layout and speaker grilles are reference-derived.' },
};

export const DEVICE_IDS = Object.keys(DEVICES) as DeviceId[];

/** Points per millimetre for a phone or laptop, from the published display density. */
export const ptPerMm = (s: PhoneSpec | LaptopSpec) => s.pt.w / ((s.px.w / s.ppi) * 25.4);
