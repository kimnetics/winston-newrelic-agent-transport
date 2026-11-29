import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Build before any test runs so that the built package tests check the current
// source, however mocha was started.
export function mochaGlobalSetup (): void {
  const root = fileURLToPath(new URL('..', import.meta.url))
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' })
}
