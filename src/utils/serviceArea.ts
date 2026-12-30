type Area = { _id: string; zones?: string[] }

export function serviceZones(areas: Area[]) {
  return [...new Set(areas.flatMap(a => a.zones ?? []))]
}

/** El pedido conserva su área interna. La urbanización y el responsable tienen prioridad
 * sobre el área anterior del cliente. Solo se consideran áreas permitidas para la sesión. */
export function serviceArea(areas: Area[], zone = '', previous = '', assigned: string[] = []) {
  const matches = zone ? areas.filter(a => a.zones?.includes(zone)) : []
  const candidates = matches.length ? matches : areas
  const byOperator = candidates.filter(a => assigned.includes(a._id))
  const available = byOperator.length ? byOperator : candidates
  return available.find(a => a._id === previous)?._id || available[0]?._id || ''
}
