#!/usr/bin/env node
/**
 * PM F3 machine-checkable tone gate.
 *
 * Greps the built bundle for the tokens that would reintroduce shame language.
 * The built output must contain ZERO matches. Run it after `npm run build`.
 *
 *   npm run build && npm run check:tone
 *
 * The token list lives here — in a Node script, never in the client bundle —
 * so the gate does not trip over its own source.
 */

import { fileURLToPath } from 'node:url'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const BANNED_TOKENS = [
  'overspent',
  'over budget',
  'you failed',
  'bad',
  'streak',
  'you missed',
  'guilt',
]

const DIST = fileURLToPath(new URL('../dist', import.meta.url))

function walk(directory) {
  const files = []
  for (const entry of readdirSync(directory)) {
    const full = join(directory, entry)
    if (statSync(full).isDirectory()) files.push(...walk(full))
    else files.push(full)
  }
  return files
}

let files
try {
  files = walk(DIST)
} catch {
  console.error('✗ dist/ not found — run `npm run build` first.')
  process.exit(1)
}

const offenders = []
for (const file of files) {
  if (!/\.(js|css|html|json)$/.test(file)) continue
  const contents = readFileSync(file, 'utf8').toLowerCase()
  for (const token of BANNED_TOKENS) {
    if (contents.includes(token)) {
      offenders.push({ file: relative(DIST, file), token })
    }
  }
}

if (offenders.length > 0) {
  console.error('✗ tone gate failed — the built bundle contains banned tokens:')
  for (const offender of offenders) {
    console.error(`   ${offender.file} → "${offender.token}"`)
  }
  process.exit(1)
}

console.log(`✓ tone gate passed — ${files.length} files scanned, 0 matches.`)
