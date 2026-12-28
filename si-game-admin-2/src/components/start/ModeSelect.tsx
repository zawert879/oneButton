import { FC } from "react"
import { client } from "@/client"
import { useAction } from "@/components/party/useAction"
import { NO_BUZZER_ATTRIBUTE } from "@/hooks/useKeyPress"
import { useGameStore } from "@/store/game"
import { Logo } from "./Logo"
import { PartyArt, QuizArt } from "./ModeArt"

const noBuzzer = { [NO_BUZZER_ATTRIBUTE]: "" }

export const ModeSelect: FC<{ onQuiz: () => void }> = ({ onQuiz }) => {
  const players = useGameStore(state => state.players)
  const { pending, run } = useAction()
  const names = players.map(player => player.name.trim()).filter(Boolean)

  const openParty = () => {
    void run(async () => {
      const { randomGames } = await import("@/party/catalog")
      await client.openParty(randomGames())
    }, 'Не удалось открыть «Одну кнопку»')
  }

  return (
    <main {...noBuzzer} className="fun-page fun-modes">
      <Logo />
      <h1>Во что играем?</h1>
      <div className="modes">
        <button type="button" className="mode" onClick={onQuiz}>
          <QuizArt />
          <span className="mode-text">
            <small>Викторина</small>
            <b>Своя игра</b>
            <span>Вопросы из пака. Отвечает тот, кто нажал первым.</span>
          </span>
        </button>
        <button type="button" className="mode" disabled={pending} onClick={openParty}>
          <PartyArt />
          <span className="mode-text">
            <small>Пати-гейм</small>
            <b>Одна кнопка</b>
            <span>Короткие мини-игры для 2–12 человек. Между играми итоги и ставки.</span>
          </span>
        </button>
      </div>
      {names.length > 0 && <p className="fun-note">Игроки с прошлого раза: {names.join(', ')}</p>}
    </main>
  )
}
