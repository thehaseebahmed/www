import { useMemo } from 'react'
import { type Act } from '../stageshow/act'
import { coinSvg, type CoinState, type FaceName } from './coin'
import './scenes.css'

/** A bot's coin, the site's own drawing of the app's. */
export function Coin({ face, size, state = 'ready' }: { face: FaceName; size: number; state?: CoinState }) {
  const html = useMemo(() => ({ __html: coinSvg(face, state, { size }) }), [face, size, state])
  return <span className="gs-coin" style={{ width: size, height: size }} suppressHydrationWarning dangerouslySetInnerHTML={html} />
}

export const wordsIn = (text: string) => text.split(' ').length

/** Writes a reply in word by word: `key` is the state's word count. */
export async function write<S extends object>(a: Act<S>, key: keyof S, text: string, gap = 45) {
  for (let i = 1; i <= wordsIn(text); i++) {
    a.put({ [key]: i } as unknown as Partial<S>)
    await a.wait(gap)
  }
}
