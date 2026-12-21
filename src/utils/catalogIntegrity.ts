import type { ProductDraft } from '../types/product'

interface PublicCatalogRow {
  publication_status?: unknown
  categories?: { is_active?: unknown } | { is_active?: unknown }[] | null
}

export function filterPublicCatalogRows<T extends PublicCatalogRow>(rows: T[]): T[] {
  return rows.filter((row) => {
    const category = Array.isArray(row.categories) ? row.categories[0] : row.categories
    return row.publication_status === 'published' && category?.is_active === true
  })
}

export function filterPublicDemoProducts<T extends { publicationStatus: string; category: string }>(
  products: T[],
  activeCategorySlugs: Set<string>,
): T[] {
  return products.filter((product) => product.publicationStatus === 'published' && activeCategorySlugs.has(product.category))
}

export function normalizePublicSpecifications(value: unknown): { label: string; value: string }[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const { label, value: specificationValue } = item as Record<string, unknown>
    if (typeof label !== 'string' || typeof specificationValue !== 'string' || !label.trim() || !specificationValue.trim()) return []
    return [{ label: label.trim(), value: specificationValue.trim() }]
  })
}

export async function resolveSignedImageUrl(
  createSignedUrl: () => Promise<{ data: { signedUrl?: string } | null; error: unknown | null }>,
): Promise<string> {
  try {
    const { data, error } = await createSignedUrl()
    return error || typeof data?.signedUrl !== 'string' ? '' : data.signedUrl
  } catch {
    return ''
  }
}

export async function resolveSignedImageUrls(
  paths: string[],
  createSignedUrls: (paths: string[]) => Promise<{ data: { path?: string | null; signedUrl?: string | null; error?: string | null }[] | null; error: unknown | null }>,
): Promise<Map<string, string>> {
  const uniquePaths = [...new Set(paths.map((path) => path.trim()).filter(Boolean))]
  const result = new Map<string, string>()
  if (!uniquePaths.length) return result
  try {
    const { data, error } = await createSignedUrls(uniquePaths)
    if (error || !Array.isArray(data)) return result
    data.forEach((entry, index) => {
      const path = typeof entry?.path === 'string' && entry.path ? entry.path : uniquePaths[index]
      if (path && !entry?.error && typeof entry?.signedUrl === 'string' && entry.signedUrl) {
        result.set(path, entry.signedUrl)
      }
    })
  } catch {
    return result
  }
  return result
}

export function extractStructuredHardwareSpecs(specifications: { label: string; value: string }[]): {
  cpu?: string
  gpu?: string
  ramGb?: number
  storageGb?: number
} {
  let cpu: string | undefined
  let gpu: string | undefined
  let ramGb: number | undefined
  let storageGb: number | undefined

  for (const { label, value } of specifications) {
    const normalized = label.trim().toLowerCase()
    const trimmed = value.trim()
    if (!trimmed) continue
    if (!cpu && /\b(cpu|processor)\b/.test(normalized) && !/\b(cooler|cooling|socket|fan|paste)\b/.test(normalized)) cpu = trimmed
    if (!gpu && /\b(gpu|graphics|video card)\b/.test(normalized) && !/\b(memory|vram|ram|cooler|clock)\b/.test(normalized)) gpu = trimmed
    if (ramGb === undefined && /\b(ram|memory)\b/.test(normalized) && !/\b(graphics|video|vram|gpu)\b/.test(normalized)) {
      ramGb = parseCapacityGb(trimmed)
    }
    if (storageGb === undefined && /\b(storage|ssd|hdd|drive)\b/.test(normalized)) {
      storageGb = parseCapacityGb(trimmed)
    }
  }
  return { cpu, gpu, ramGb, storageGb }
}

function parseCapacityGb(value: string): number | undefined {
  const match = value.match(/\b(\d+(?:\.\d+)?)\s*(tb|gb)\b/i)
  if (!match) return undefined
  const amount = Number(match[1])
  if (!Number.isFinite(amount) || amount <= 0) return undefined
  return match[2].toLowerCase() === 'tb' ? Math.round(amount * 1024) : Math.round(amount)
}

export function imageDisplayState(src: string, failedSrc: string | null): 'image' | 'fallback' {
  return !src.trim() || failedSrc === src ? 'fallback' : 'image'
}

export function validateProductForPublish(product: ProductDraft): string[] {
  const missing: string[] = []
  if (!product.name.trim()) missing.push('product name')
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug.trim())) missing.push('valid URL slug')
  if (!product.sku.trim()) missing.push('SKU')
  if (!product.brand.trim()) missing.push('brand')
  if (!product.model.trim()) missing.push('model')
  if (!product.categoryId) missing.push('category')
  if (!product.condition) missing.push('condition')
  if (!product.description.trim()) missing.push('description')
  if (product.price == null || !Number.isFinite(product.price) || product.price <= 0) missing.push('price greater than zero')
  if (!/^[A-Z]{3}$/.test(product.currency.trim().toUpperCase())) missing.push('three-letter currency')
  if (!product.availabilityStatus) missing.push('availability status')
  if (!normalizePublicSpecifications(product.specifications).length) missing.push('at least one complete specification')
  return missing
}
