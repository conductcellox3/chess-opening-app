import { describe, it, expect, vi } from 'vitest'
import { createEngineService, DIFFICULTIES } from './EngineService.js'

// UCI に応答するフェイク Worker
function fakeWorker() {
  const w = {
    onmessage: null,
    sent: [],
    postMessage(cmd) {
      this.sent.push(cmd)
      const reply = (line) => this.onmessage && this.onmessage({ data: line })
      Promise.resolve().then(() => {
        if (cmd === 'uci') reply('uciok')
        else if (cmd === 'isready') reply('readyok')
        else if (cmd.startsWith('go')) reply('bestmove e2e4')
      })
    },
    terminate() { this.terminated = true },
  }
  return w
}

describe('EngineService', () => {
  it('defines weak/medium/strong difficulties', () => {
    expect(DIFFICULTIES.weak.skill).toBe(2)
    expect(DIFFICULTIES.strong.label).toBe('強')
  })
  it('initializes and returns a best move', async () => {
    const w = fakeWorker()
    const eng = createEngineService(w)
    await eng.init()
    eng.setSkill(8)
    const mv = await eng.bestMove('startpos-fen', { movetime: 100 })
    expect(mv).toBe('e2e4')
    expect(w.sent).toContain('uci')
    expect(w.sent.some((c) => c.startsWith('setoption name Skill Level'))).toBe(true)
    expect(w.sent.some((c) => c.startsWith('position fen startpos-fen'))).toBe(true)
  })
})
