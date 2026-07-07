export const DIFFICULTIES = {
  weak: { label: '弱', skill: 2, movetime: 300 },
  medium: { label: '中', skill: 8, movetime: 600 },
  strong: { label: '強', skill: 18, movetime: 1200 },
}

/**
 * UCI エンジンの薄いラッパー。worker は {postMessage, onmessage, terminate}。
 * @param {{postMessage:Function, onmessage:Function, terminate:Function}} worker
 */
export function createEngineService(worker) {
  let waiter = null // { match:(line)=>any|undefined, resolve }
  worker.onmessage = (e) => {
    const line = typeof e.data === 'string' ? e.data : ''
    if (waiter) {
      const value = waiter.match(line)
      if (value !== undefined) {
        const w = waiter
        waiter = null
        w.resolve(value)
      }
    }
  }
  function send(cmd) { worker.postMessage(cmd) }
  function await_(match) {
    return new Promise((resolve) => { waiter = { match, resolve } })
  }

  return {
    async init() {
      send('uci')
      await await_((l) => (l === 'uciok' ? true : undefined))
      send('isready')
      await await_((l) => (l === 'readyok' ? true : undefined))
    },
    setSkill(level) {
      send(`setoption name Skill Level value ${level}`)
    },
    async bestMove(fen, { movetime }) {
      send(`position fen ${fen}`)
      send(`go movetime ${movetime}`)
      return await_((l) => {
        const m = l.match(/^bestmove\s+(\S+)/)
        return m ? m[1] : undefined
      })
    },
    dispose() { worker.terminate() },
  }
}
