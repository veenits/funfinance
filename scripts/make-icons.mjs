#!/usr/bin/env node
/**
 * Item 8: writes public/icons/icon-192.png and icon-512.png.
 * A simple mark — the app's "+" on stone-800 — as real PNGs, no design tooling needed.
 * Run with: node scripts/make-icons.mjs
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const OUT_DIR = fileURLToPath(new URL('../public/icons', import.meta.url))
const BG = [0x29, 0x25, 0x24] // stone-800, the app bar colour
const FG = [0xff, 0xff, 0xff]

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}
function png(size) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // colour type: truecolour RGB
  const bar = Math.round(size * 0.12)
  const arm = Math.round(size * 0.3)
  const centre = Math.floor(size / 2)
  const rows = []
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3) // filter byte 0 + RGB per pixel
    for (let x = 0; x < size; x++) {
      const vertical = Math.abs(x - centre) <= bar / 2 && Math.abs(y - centre) <= arm
      const horizontal = Math.abs(y - centre) <= bar / 2 && Math.abs(x - centre) <= arm
      const [r, g, b] = vertical || horizontal ? FG : BG
      row[1 + x * 3] = r
      row[2 + x * 3] = g
      row[3 + x * 3] = b
    }
    rows.push(row)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
mkdirSync(OUT_DIR, { recursive: true })
for (const size of [192, 512]) writeFileSync(`${OUT_DIR}/icon-${size}.png`, png(size))
console.log('Wrote icon-192.png and icon-512.png')
