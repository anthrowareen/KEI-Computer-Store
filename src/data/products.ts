import type { Product } from '../types/product'
import { store } from '../config/store'
import {
  exampleProductDefinitions,
  exampleProductsByCategory,
  getExampleProductsByCategory,
  type ExampleProductSeed,
} from './exampleProducts'

function toDemoProduct(seed: ExampleProductSeed): Product {
  const image = {
    id: `demo-image-${seed.id}`,
    productId: seed.id,
    storagePath: seed.imageUrl,
    altText: seed.imageAlt,
    sortOrder: 0,
    publicUrl: seed.imageUrl,
  }

  return {
    ...seed,
    model: seed.name,
    categoryId: seed.category,
    currency: store.currency,
    condition: null,
    availabilityStatus: 'check_at_store',
    publicationStatus: 'published',
    images: [image],
    isFeatured: seed.featuredIn.length > 0,
    includedAccessories: [],
    warrantyDetails: '',
    conditionNotes: '',
    knownDefects: '',
    updatedAt: null,
  }
}

export const products: Product[] = exampleProductDefinitions.map(toDemoProduct)

export { exampleProductsByCategory, getExampleProductsByCategory, type ExampleProductSeed }
