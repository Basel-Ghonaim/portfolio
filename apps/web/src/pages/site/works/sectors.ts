import { SECTORS } from '@portfolio/shared/works';
import type { PublicWork, Sector } from '@portfolio/shared/works';

export const SECTOR_NAMES: Record<Sector, string> = {
  restaurant: 'مطعم',
  education: 'تعليم',
  store: 'متجر',
  company: 'شركة',
};

export type SectorWorks = { sector: Sector; works: PublicWork[] };

/** The works by sector, in the sectors' order. A sector with none is left out. */
export function groupBySector(works: PublicWork[]): SectorWorks[] {
  return SECTORS.map((sector) => ({
    sector,
    works: works.filter((work) => work.sector === sector),
  })).filter((group) => group.works.length > 0);
}

/** The id of a sector's section, which its chip links to. */
export const sectorId = (sector: Sector) => `sector-${sector}`;
