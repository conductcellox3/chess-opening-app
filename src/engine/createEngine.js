import { createEngineService } from './EngineService.js'

// public/engine/ に同梱した lite-single Worker を base パス込みで読み込む。
// （シングルスレッド版なので COOP/COEP 不要、GitHub Pages のサブパスでも動く）
const ENGINE_URL = import.meta.env.BASE_URL + 'engine/stockfish-18-lite-single.js'

/** 本番用: 実 Stockfish Worker を起動して EngineService を返す */
export function createEngine() {
  const worker = new Worker(ENGINE_URL)
  return createEngineService(worker)
}
