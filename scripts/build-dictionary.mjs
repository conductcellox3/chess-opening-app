import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Chess } from 'chess.js'
import { pgnToSans, buildEntry } from './dictionaryBuild.js'
import { JA_OPENINGS } from './ja-openings.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SRC_DIR = join(__dirname, '..', 'data-src', 'lichess-openings')
const OUT = join(__dirname, '..', 'src', 'data', 'dictionary.json')

function isLegal(sans) {
  const game = new Chess()
  try {
    for (const san of sans) game.move(san)
    return true
  } catch {
    return false
  }
}

const entries = []
const seen = new Set()
let skipped = 0
for (const vol of ['a', 'b', 'c', 'd', 'e']) {
  const text = readFileSync(join(SRC_DIR, `${vol}.tsv`), 'utf8')
  const lines = text.split(/\r?\n/).filter(Boolean)
  for (const line of lines.slice(1)) { // skip header
    const [eco, name, pgn] = line.split('\t')
    if (!eco || !name || !pgn) { skipped++; continue }
    const sans = pgnToSans(pgn)
    if (sans.length === 0 || !isLegal(sans)) { skipped++; continue }
    const entry = buildEntry(eco, name, sans, JA_OPENINGS)
    let uid = entry.id
    let n = 2
    while (seen.has(uid)) { uid = `${entry.id}-${n}`; n++ }
    entry.id = uid
    seen.add(uid)
    entries.push(entry)
  }
}

writeFileSync(OUT, JSON.stringify(entries) + '\n')
console.log(`dictionary.json: ${entries.length} entries (${skipped} skipped)`)
