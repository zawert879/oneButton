import { FC } from "react"
import { FitText } from "@/components/FitText"
import { FunPage } from "@/components/start/FunPage"
import { KeySearchPhase } from "@/data"
import { useKeySearchInput } from "@/hooks/useKeySearchInput"
import { useWindowFocus } from "@/hooks/useWindowFocus"
import { useGameStore } from "@/store/game"
import type { KeySearchState, Player } from "@/types"
import { keyLabel } from "@/utils/keys"
import { KeySearchControls } from "./KeySearchControls"
import { searchedName, takenText, withoutKeyText } from "./keySearchText"

const FOCUS_HINT = 'Кнопка подключена к этому экрану? Щёлкните по нему мышкой'

const textOf = (search: KeySearchState, players: Player[]): { title: string, note: string } => {
  const { phase, playerId, isSecond } = search
  const name = searchedName(players, playerId)
  switch (phase) {
    case KeySearchPhase.Waiting:
      return { title: isSecond ? `${name}, нажми вторую кнопку` : `${name}, нажми свою кнопку`, note: '' }
    case KeySearchPhase.Taken:
      return { title: `${name}, нажми другую кнопку`, note: takenText(search, players) }
    case KeySearchPhase.Found:
      return { title: isSecond ? `${name}, вторая кнопка определена` : `${name}, кнопка определена`, note: '' }
    case KeySearchPhase.Done:
      return { title: 'Готово!', note: withoutKeyText(players) }
  }
}

const Stage: FC<{ search: KeySearchState }> = ({ search }) => {
  const players = useGameStore(state => state.players)
  const focused = useWindowFocus()
  useKeySearchInput()
  const { phase, code, position, total } = search
  const { title, note } = textOf(search, players)
  const isDone = phase === KeySearchPhase.Done

  return (
    <FunPage className="key-search">
      <section className="key-search-card" data-phase={phase} role="status" aria-live="assertive">
        {total > 1 && !isDone && <p className="key-search-step">Кнопка {position} из {total}</p>}
        <kbd key={`${position}-${phase}-${code ?? ''}`} className="key-search-cap">{isDone ? '✓' : keyLabel(code) || '?'}</kbd>
        <div className="key-search-title"><FitText min={20}>{title}</FitText></div>
        <div className="key-search-note"><FitText min={14}>{note || (focused ? '' : FOCUS_HINT)}</FitText></div>
        <KeySearchControls search={search} />
      </section>
    </FunPage>
  )
}

export const KeySearchStage: FC = () => {
  const search = useGameStore(state => state.keySearch)
  return search && <Stage search={search} />
}
