import { getCategorias } from './conteudo'

export interface CategoryInfo {
  label: string
  symbol: string
  parent_id: string | null
  parent_slug: string | null
}

export type CategoryLabelMap = Record<string, CategoryInfo>

/** Mapa slug → nome e símbolo da categoria. Só no servidor. */
export async function getCategoryLabelMap(): Promise<CategoryLabelMap> {
  try {
    const cats = await getCategorias()
    const slugDe: Record<string, string> = Object.fromEntries(cats.map(c => [c.id, c.slug]))
    return Object.fromEntries(cats.map(c => [c.slug, {
      label: c.label,
      symbol: c.symbol,
      parent_id: c.parent_id ?? null,
      parent_slug: c.parent_id ? slugDe[c.parent_id] ?? null : null,
    }]))
  } catch {
    return {}
  }
}

/** Resolves a category slug to its display label.
 *  Falls back to capitalizing the slug if not found in map. */
export function resolveCategoryLabel(slug: string, map: CategoryLabelMap): string {
  return map[slug]?.label ?? (slug.charAt(0).toUpperCase() + slug.slice(1))
}

export function resolveCategorySymbol(slug: string, map: CategoryLabelMap): string | null {
  return map[slug]?.symbol ?? null
}

/** Returns the full label chain: "Parent → Child" if parent exists, else just the label. */
export function resolveCategoryChain(slug: string, map: CategoryLabelMap): string {
  const info = map[slug]
  if (!info) return slug.charAt(0).toUpperCase() + slug.slice(1)
  if (info.parent_slug && map[info.parent_slug]) {
    return `${map[info.parent_slug].label} → ${info.label}`
  }
  return info.label
}
