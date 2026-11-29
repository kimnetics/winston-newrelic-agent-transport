import { expect } from 'chai'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

// These tests load the built package by name, so they check the entry points in
// package.json and the files tsup writes to dist. The mocha global setup in
// setup.ts builds first.
const packageName = 'winston-newrelic-agent-transport'

interface PackageExports {
  default: unknown
  NewrelicTransport: unknown
}

// Collects every file path named by an entry point field, including the nested
// conditions of the exports map.
const collectPaths = (value: unknown): string[] => {
  if (typeof value === 'string') {
    return [value]
  }
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).flatMap(collectPaths)
  }
  return []
}

describe('built package', () => {
  it('should have a built file for every entry point in package.json', () => {
    const manifestUrl = new URL('../package.json', import.meta.url)
    const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8')) as Record<string, unknown>
    const paths = collectPaths([manifest.main, manifest.module, manifest.types, manifest.exports])

    expect(paths).to.include('./dist/index.d.ts')
    expect(paths).to.include('./dist/index.d.cts')
    for (const path of paths) {
      expect(existsSync(new URL(`../${path}`, import.meta.url)), path).to.equal(true)
    }
  })

  it('should provide the class through require', () => {
    const require = createRequire(import.meta.url)
    const loaded = require(packageName) as PackageExports
    expect(loaded.NewrelicTransport).to.be.a('function')
    expect(loaded.default).to.equal(loaded.NewrelicTransport)
  })

  it('should provide the class through import', async () => {
    const loaded = await import(packageName) as PackageExports
    expect(loaded.NewrelicTransport).to.be.a('function')
    expect(loaded.default).to.equal(loaded.NewrelicTransport)
  })
})
