import assert from 'node:assert/strict'
import test from 'node:test'
import {
  extractStructuredHardwareSpecs,
  resolveSignedImageUrls,
} from '../src/utils/catalogIntegrity.ts'
import {
  configuredInquiryLinks,
  createInquiryMessage,
  validDirectionsUrl,
  validPhoneHref,
} from '../src/utils/productInquiry.ts'

test('resolveSignedImageUrls batches unique paths and skips failed entries', async () => {
  let receivedPaths = []
  const result = await resolveSignedImageUrls(
    ['products/a.png', 'products/b.png', 'products/a.png', '  '],
    async (paths) => {
      receivedPaths = paths
      return {
        data: [
          { path: 'products/a.png', signedUrl: 'https://example.invalid/a', error: null },
          { path: 'products/b.png', signedUrl: null, error: 'not found' },
        ],
        error: null,
      }
    },
  )

  assert.deepEqual(receivedPaths, ['products/a.png', 'products/b.png'])
  assert.equal(result.get('products/a.png'), 'https://example.invalid/a')
  assert.equal(result.has('products/b.png'), false)
})

test('resolveSignedImageUrls returns an empty map when batch signing fails', async () => {
  const fromError = await resolveSignedImageUrls(['products/a.png'], async () => ({ data: null, error: new Error('boom') }))
  const fromThrow = await resolveSignedImageUrls(['products/a.png'], async () => { throw new Error('network') })
  assert.equal(fromError.size, 0)
  assert.equal(fromThrow.size, 0)
})

test('extractStructuredHardwareSpecs parses confirmed specs without mistaking VRAM for RAM', () => {
  const parsed = extractStructuredHardwareSpecs([
    { label: 'Processor', value: 'AMD Ryzen 7 7840HS' },
    { label: 'Graphics memory', value: '8 GB GDDR6' },
    { label: 'Memory', value: '16 GB DDR5' },
    { label: 'Storage', value: '1 TB NVMe SSD' },
    { label: 'Graphics', value: 'GeForce RTX 4060' },
  ])

  assert.deepEqual(parsed, {
    cpu: 'AMD Ryzen 7 7840HS',
    gpu: 'GeForce RTX 4060',
    ramGb: 16,
    storageGb: 1024,
  })
})

test('extractStructuredHardwareSpecs leaves absent or unparseable fields undefined', () => {
  const parsed = extractStructuredHardwareSpecs([
    { label: 'Color', value: 'Silver' },
    { label: 'Storage', value: 'See store for options' },
  ])

  assert.deepEqual(parsed, {
    cpu: undefined,
    gpu: undefined,
    ramGb: undefined,
    storageGb: undefined,
  })
})

test('productInquiry builds safe links and rejects invalid protocols or hosts', () => {
  const message = createInquiryMessage({ name: 'Test Laptop', sku: 'SKU-1', slug: 'test-laptop' }, 'https://shop.example.com/')
  assert.match(message, /https:\/\/shop\.example\.com\/products\/test-laptop/)

  const links = configuredInquiryLinks(message, {
    email: 'sales@shop.example.com',
    telegram: 'https://t.me/keistore',
    whatsapp: 'https://wa.me/85512345678',
    facebook: 'https://evil.example.com/keistore',
  })
  assert.deepEqual(links.map((link) => link.label), ['Email inquiry', 'Open Telegram', 'Open WhatsApp'])

  assert.equal(validDirectionsUrl('https://maps.example.com/kei', '123 Main St'), 'https://maps.example.com/kei')
  assert.equal(validDirectionsUrl('javascript:alert(1)', '123 Main St'), null)
  assert.equal(validDirectionsUrl('https://maps.example.com/kei', '   '), null)
  assert.equal(validPhoneHref('+855 12-345-678'), 'tel:+85512345678')
  assert.equal(validPhoneHref('not-a-phone'), null)
})
