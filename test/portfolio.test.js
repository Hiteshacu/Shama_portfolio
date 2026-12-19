import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { awards, education, more, projects, github, linkedin } from '../src/data.js'
import { scout } from '../src/scout.js'

test('Portfolio distinguishes source-backed work and the prototype', () => {
  const slugs = [...projects.filter((p) => p.repo).map((p) => p.repo), ...more.map(([repo]) => repo)]
  assert.equal(slugs.length, 11)
  assert.equal(new Set(slugs).size, 11)
  assert.equal(github, 'https://github.com/Shama-patwardhan')
  assert.ok(linkedin.endsWith('/shama-patwardhan-566985293/'))
  assert.deepEqual(
    projects.filter((p) => !p.repo).map((p) => p.title),
    ['SURAKSHA'],
  )
  assert.equal(education.length, 3)
  assert.equal(awards.length, 8)
  for (const [, , , , url] of awards) if (url) assert.equal(new URL(url).protocol, 'https:')
})

test('Local résumé, artwork and internal links resolve', () => {
  const html = readFileSync('index.html', 'utf8')
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes('id="' + id + '"'))
  for (const [, asset] of html.matchAll(/(?:href|src)="(\/[^"]+)"/g)) {
    const data = readFileSync((asset.startsWith('/src/') ? '.' : 'public') + asset)
    assert.ok(data.length > 0)
    if (asset.endsWith('.pdf')) assert.equal(data.toString('ascii', 0, 5), '%PDF-')
  }
})

test('Scout joints and scarf remain finite during walk, flight and landing', () => {
  const { animate, root } = scout()
  for (let i = 0; i < 240; i++) {
    animate(i / 60, 1 / 60, i < 60 ? 0 : i < 120 ? 4.7 : 8, i > 120 && i < 200)
    root.updateMatrixWorld()
    root.traverse((o) => {
      assert.ok(o.matrixWorld.elements.every(Number.isFinite))
      if (o.geometry?.type === 'PlaneGeometry')
        assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    })
  }
})
