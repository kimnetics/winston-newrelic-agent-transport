import { expect } from 'chai'
import { createRequire } from 'node:module'

// These tests load the built package by name, so they check the entry points in
// package.json and the files tsup writes to dist. The test script builds first.
const packageName = 'winston-newrelic-agent-transport'

interface PackageExports {
  default: unknown
  NewrelicTransport: unknown
}

describe('built package', () => {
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
