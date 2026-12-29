import { useMemo } from 'react'
import { useLoaded } from '../../hooks/useLoaded'
import { loadBrands } from '../crimebrands/brandData'
import type { TeamLookup } from './TeamSheet'

/** ตัวละคร Crimebrand และบิลด์ที่หน้าทีมใช้อ้างถึง */
export function useTeamLookup(): { lookup: TeamLookup | null; failed: boolean; retry: () => void } {
  const { data, failed, retry } = useLoaded(loadBrands)
  const lookup = useMemo(() => data && {
    byId: data.byId, buildById: data.buildById, brandById: new Map(data.brands.map(b => [b.id, b])),
  }, [data])
  return { lookup, failed, retry }
}
