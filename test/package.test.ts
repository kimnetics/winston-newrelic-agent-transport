import { expect } from 'chai'
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'tsup'

// These tests build the package into a new temporary directory and load it from
// there by name, so they check the entry points in package.json against the files
// the current tsup config produces. Files left in dist by an earlier build cannot
// satisfy them, and dist itself is not touched.
const packageName = 'winston-newrelic-agent-transport'
const root = fileURLToPath(new URL('..', import.meta.url))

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
  let packageDir: string

  before(async function () {
    this.timeout(30000)

    // The directory is inside node_modules so that the built files can find the
    // dependencies of the package, and so that git ignores it.
    packageDir = mkdtempSync(join(root, 'node_modules', '.package-test-'))
    copyFileSync(join(root, 'package.json'), join(packageDir, 'package.json'))

    await build({ outDir: join(packageDir, 'dist'), silent: true })
  })

  after(() => {
    if (packageDir !== undefined) {
      rmSync(packageDir, { recursive: true, force: true })
    }
  })

  it('should have a built file for every entry point in package.json', () => {
    const manifest = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8')) as Record<string, unknown>
    const paths = collectPaths([manifest.main, manifest.module, manifest.types, manifest.exports])

    expect(paths).to.include('./dist/index.d.ts')
    expect(paths).to.include('./dist/index.d.cts')
    for (const path of paths) {
      expect(existsSync(join(packageDir, path)), path).to.equal(true)
    }
  })

  it('should provide the class through require', () => {
    // A package can load itself by name, which goes through its exports map.
    const require = createRequire(join(packageDir, 'package.json'))
    expect(require.resolve(packageName)).to.equal(join(packageDir, 'dist', 'index.cjs'))

    const loaded = require(packageName) as PackageExports
    expect(loaded.NewrelicTransport).to.be.a('function')
    expect(loaded.default).to.equal(loaded.NewrelicTransport)
  })

  it('should provide the class through import', async () => {
    // The import has to come from a file inside the temporary package for the
    // name to resolve to that package.
    const loaderPath = join(packageDir, 'load.mjs')
    writeFileSync(loaderPath, `export * from '${packageName}'\nexport { default } from '${packageName}'\n`)

    const loaded = await import(pathToFileURL(loaderPath).href) as PackageExports
    expect(loaded.NewrelicTransport).to.be.a('function')
    expect(loaded.default).to.equal(loaded.NewrelicTransport)
  })
})
