import { FC, useCallback } from "react"
import { Button } from "antd"
import { ArrowLeftOutlined, UserAddOutlined } from "@ant-design/icons"
import { client } from "@/client"
import { PackList } from "@/components/initial/PackList"
import { PlayerList } from "@/components/initial/PlayerList"
import { PlayersReset } from "@/components/initial/PlayersReset"
import { KeySearchButton } from "@/components/keys/KeySearchButton"
import { UploadPack } from "@/components/UploadPack"
import { useGameStore } from "@/store/game"
import { notifyError } from "@/utils/notify"

export const QuizSetup: FC<{ onBack: () => void }> = ({ onBack }) => {
  const players = useGameStore(state => state.players)

  const removePlayer = useCallback(async (playerId: string) => {
    try {
      await client.removePlayer(playerId)
    } catch (error) {
      notifyError(error, 'Не удалось удалить игрока')
    }
  }, [])

  const addPlayer = useCallback(async () => {
    try {
      await client.addPlayer()
    } catch (error) {
      notifyError(error, 'Не удалось добавить игрока')
    }
  }, [])

  return (
    <main className="fun-page">
      <header className="fun-head">
        <h1>Своя игра</h1>
        <Button size="large" icon={<ArrowLeftOutlined />} onClick={onBack}>Назад</Button>
      </header>
      <div className="fun-columns">
        <section aria-label="Игроки" className="fun-card">
          <h2>Игроки</h2>
          <PlayerList players={players} deletePlayer={removePlayer} />
          <Button type="primary" size="large" block className="mt-2" icon={<UserAddOutlined />} onClick={() => { void addPlayer() }}>
            Новый игрок
          </Button>
          <KeySearchButton size="large" block className="mt-2" />
          <PlayersReset players={players} className="mt-2" />
        </section>
        <section aria-label="Выбор пака" className="fun-card">
          <h2>Выбор пака</h2>
          <PackList />
          <UploadPack />
        </section>
      </div>
    </main>
  )
}
