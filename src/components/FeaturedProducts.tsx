import { ArrowRight } from 'lucide-react'
import { useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../state/CatalogContext'
import { ProductCard } from './ProductCard'

const tabs = [
  { id: 'featured', label: 'Featured' },
  { id: 'laptops', label: 'Laptops' },
  { id: 'pc-components', label: 'Components' },
] as const

export function FeaturedProducts() {
  const { products, loading, error, mode } = useCatalog()
  const [selected, setSelected] = useState<string>('featured')
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const visibleProducts = (selected === 'featured' ? products.filter((product) => product.isFeatured) : products.filter((product) => product.category === selected)).slice(0, 4)

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = tabs.length - 1
    if (nextIndex === null) return
    event.preventDefault()
    setSelected(tabs[nextIndex].id)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <section className="home-section featured-section" aria-labelledby="featured-heading">
      <div className="section-heading-row">
        <div>
          <p className="eyebrow">A few ideas to get started</p>
          <h2 id="featured-heading">Featured products</h2>
          <p className="section-description">{mode === 'demo' ? 'Explore example products and compare their specifications.' : 'Explore published products and compare their specifications.'}</p>
        </div>
        <Link className="section-link" to="/products">Browse all products <ArrowRight size={16} /></Link>
      </div>
      <div className="product-tabs" role="tablist" aria-label="Featured product categories">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => { tabRefs.current[index] = element }}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            tabIndex={selected === tab.id ? 0 : -1}
            aria-selected={selected === tab.id}
            aria-controls="featured-product-panel"
            onClick={() => setSelected(tab.id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {loading && <p className="catalog-state" role="status">Loading products…</p>}
      {!loading && error && <p className="catalog-state" role="alert">{error}</p>}
      {!loading && !error && !visibleProducts.length && <p className="catalog-state">No products are available in this section yet.</p>}
      {!loading && !error && visibleProducts.length > 0 && <div id="featured-product-panel" className="product-grid" role="tabpanel" aria-labelledby={`tab-${selected}`}>
        {visibleProducts.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>}
      {mode === 'demo' && <p className="demo-note">Demo products are examples and are not verified store inventory.</p>}
    </section>
  )
}
