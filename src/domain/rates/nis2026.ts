import type { Cents, NisClassRow } from '../types';
import { row } from './classRow';

export const NIS_CLASSES_2026: NisClassRow[] = [
  row('I', 200, 339.99, 867, 1472.99, 270.0, 14.6, 29.2, 43.8, 2.2),
  row('II', 340, 449.99, 1473, 1949.99, 395.0, 21.3, 42.6, 63.9, 3.2),
  row('III', 450, 609.99, 1950, 2642.99, 530.0, 28.6, 57.2, 85.8, 4.3),
  row('IV', 610, 759.99, 2643, 3292.99, 685.0, 37.0, 74.0, 111.0, 5.56),
  row('V', 760, 929.99, 3293, 4029.99, 845.0, 45.6, 91.2, 136.8, 6.84),
  row('VI', 930, 1119.99, 4030, 4852.99, 1025.0, 55.4, 110.8, 166.2, 8.32),
  row('VII', 1120, 1299.99, 4853, 5632.99, 1210.0, 65.3, 130.6, 195.9, 9.8),
  row('VIII', 1300, 1489.99, 5633, 6456.99, 1395.0, 75.3, 150.6, 225.9, 11.3),
  row('IX', 1490, 1709.99, 6457, 7409.99, 1600.0, 86.4, 172.8, 259.2, 12.96),
  row('X', 1710, 1909.99, 7410, 8276.99, 1810.0, 97.7, 195.4, 293.1, 14.66),
  row('XI', 1910, 2139.99, 8277, 9272.99, 2025.0, 109.4, 218.8, 328.2, 16.42),
  row('XII', 2140, 2379.99, 9273, 10312.99, 2260.0, 122.0, 244.0, 366.0, 18.3),
  row('XIII', 2380, 2629.99, 10313, 11396.99, 2505.0, 135.3, 270.6, 405.9, 20.3),
  row('XIV', 2630, 2919.99, 11397, 12652.99, 2775.0, 149.9, 299.8, 449.7, 22.49),
  row('XV', 2920, 3137.99, 12653, 13599.99, 3029.0, 163.6, 327.2, 490.8, 24.55),
  row('XVI', 3138, null, 13600, null, 3138.0, 169.5, 339.0, 508.5, 25.43),
];

export const NIS_2026_TOTAL_RATE_PCT = 16.2;
export const NIS_2026_TOTAL_RATE_BPS = 1620;
export const NIS_2026_EFFECTIVE_FROM = '2026-01-05';
export const NIS_2026_EFFECTIVE_TO: string = '2027-01-03';
export const NIS_2026_STATUTORY_SOURCE =
  'Finance Act 2025 (Act No. 14 of 2025), s. 8; National Insurance Act Chap. 32:01, Second Schedule, Table A10';
export const NIS_2026_NIBTT_SOURCE = 'https://www.nibtt.net/Contribution_Rates/NISContributions20260105.pdf';

export type { Cents };
