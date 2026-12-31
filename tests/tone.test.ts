import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Tone gate at source level. The same token list is applied to the built bundle by
 * scripts/tone-gate.mjs. Red is allowed (spec v2.2); shaming copy is not.
 * The list lives in the test, never in src/, so the bundle cannot trip over its own guard.
 */
const BANNED_TOKENS = ['overspent', 'over budget', 'you failed', 'failed', 'bad', 'streak', 'you missed', 'guilt']

function walk(directory: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(directory)) {
    const full = join(directory, entry)
    if (statSync(full).isDirectory()) files.push(...walk(full))
    else files.push(full)
  }
  return files
}

describe('tone', () => {
  it('has no banned token anywhere in the shipped source', () => {
    const root = fileURLToPath(new URL('..', import.meta.url))
    const files = walk(join(root, 'src'))
    expect(files.length).toBeGreaterThan(0)
    const offenders: string[] = []
    for (const file of files) {
      const contents = readFileSync(file, 'utf8').toLowerCase()
      for (const token of BANNED_TOKENS) {
        if (contents.includes(token)) offenders.push(`${file}: ${token}`)
      }
    }
    expect(offenders).toEqual([])
  })
})
