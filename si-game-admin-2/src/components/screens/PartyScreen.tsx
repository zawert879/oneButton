import { FC, useEffect, useRef, useState } from "react"
import Router from "next/router"
import { client } from "@/client"
import { ConnectionBanner } from "@/components/ConnectionBanner"
import { Event } from "@/data"
import { useKeyPress } from "@/hooks/useKeyPress"
import type { Party } from "@/party"
import { mergePlayers } from "@/store/players"
import type { EventUpdatePlayers, Player } from "@/types"
import { errorText, notifyError, notifyErrorText } from "@/utils/notify"

const REPEATED_ERROR_MS = 10_000

export const PartyScreen: FC = () => {
  const rootRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const { setIsEnable } = useKeyPress()

  useEffect(() => {
    setIsEnable(false)
    return () => setIsEnable(true)
  }, [setIsEnable])

  useEffect(() => {
    const root = rootRef.current
    if (!root) {
      return
    }

    let active = true
    let party: Party | null = null
    let players: Player[] = []
    let loadSeq = 0
    let lastError = { text: '', at: 0 }

    const show = (next: Player[]) => {
      players = next
      party?.setPlayers(players)
    }

    const report = (error: unknown, action: string) => {
      const text = errorText(error)
      if (!active || (text === lastError.text && Date.now() - lastError.at < REPEATED_ERROR_MS)) {
        return
      }
      lastError = { text, at: Date.now() }
      notifyError(error, action)
    }

    const save = (request: Promise<void>, action: string) => {
      request.catch(error => report(error, action))
    }

    const load = async () => {
      const seq = ++loadSeq
      try {
        const games = await client.getGames()
        const game = games.at(-1)
        if (!game) {
          notifyErrorText('На сервере нет ни одной игры')
          return
        }
        await client.selectGame(game.gameId)
        const loaded = await client.getPlayers()
        if (active && seq === loadSeq) {
          show(loaded)
        }
      } catch (error) {
        report(error, 'Не удалось получить игроков')
      }
    }

    const unsubscribers = [
      client.on<EventUpdatePlayers>(Event.OnUpdatePlayers, update => show(mergePlayers(players, update))),
      client.on(Event.OnExit, () => { void load() }),
      client.onReconnect(() => { void load() }),
    ]

    import("@/party").then(({ createParty }) => {
      if (!active) {
        return
      }
      party = createParty(root, {
        onAdd: ({ name, keyboardKey }) => save(client.addPlayer(name, keyboardKey), 'Игрок не сохранён'),
        onRename: (playerId, name) => save(client.updatePlayer(playerId, name), 'Имя не сохранено'),
        onRemove: playerId => save(client.removePlayer(playerId), 'Игрок не удалён'),
        onReset: () => save(client.resetPlayers(), 'Игроки не сброшены'),
        onScores: scores => save(client.setPartyScores(scores), 'Счёт не сохранён'),
        onExit: () => { void Router.push('/player') },
      })
      void load()
    }).catch(error => {
      console.error(error)
      if (active) {
        setFailed(true)
      }
    })

    return () => {
      active = false
      unsubscribers.forEach(unsubscribe => unsubscribe())
      party?.destroy()
    }
  }, [])

  return (
    <>
      <ConnectionBanner />
      <div ref={rootRef} className="party" />
      {failed && (
        <div className="fixed inset-0 flex items-center justify-center text-2xl">Не удалось загрузить игры, обновите страницу</div>
      )}
    </>
  )
}
