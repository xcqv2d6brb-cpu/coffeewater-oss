import type { Water } from './scoring';
import data from '@/data/delisted.json';

export type DelistedReason = 'discontinued' | 'unverified';

export type DelistedWater = Water & {
  delistedNote: DelistedReason;
  delistedAt: string;
};

const DELISTED = data as DelistedWater[];

export function allDelisted(): DelistedWater[] {
  return DELISTED;
}

export function findDelisted(id: string): DelistedWater | undefined {
  return DELISTED.find((w) => w.id === id);
}
