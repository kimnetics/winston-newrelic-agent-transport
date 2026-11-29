import { expect } from 'chai'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { build } from 'tsup'

// These tests load the built package by name, so they check the entry points in
// package.json and the files tsup writes to dist.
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
  // Build first so that the tests check the current source. The files are written
  // over the existing ones rather than after emptying dist, so a test run does not
  // remove files that another run or a publish is reading.
  before(async function () {
    this.timeout(30000)
    await build({ clean: false, silent: true })
  })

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
