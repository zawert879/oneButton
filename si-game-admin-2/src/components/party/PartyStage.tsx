import { FC, useEffect, useRef, useState } from "react"
import { client } from "@/client"
import { useKeyPress } from "@/hooks/useKeyPress"
import type { Party, PartyStageOwner } from "@/party"
import { useGameStore } from "@/store/game"
import type { PartyState } from "@/types"

const RETRY_MS = 2_000

const ownerOf = ({ stageId }: PartyState): PartyStageOwner => {
  if (!stageId) {
    return 'free'
  }
  return stageId === client.stageId ? 'mine' : 'other'
}

const claim = (force: boolean) => {
  client.claimPartyStage(force).catch(error => console.warn(error))
}

export const PartyStage: FC = () => {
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
    let retryTimer: ReturnType<typeof setTimeout> | undefined

    const sync = () => {
      const { party: state, betEndsAt } = useGameStore.getState()
      if (!active || !party || !state) {
        return
      }
      const owner = ownerOf(state)
      if (owner === 'free') {
        claim(false)
      }
      party.setState(state, owner, betEndsAt)
    }

    const unsubscribe = useGameStore.subscribe((state, previous) => {
      if (state.party !== previous.party) {
        sync()
      }
    })

    import("@/party").then(({ createParty }) => {
      if (!active) {
        return
      }
      party = createParty(root, {
        onPress: code => client.keyPress(code, code),
        onLink: (code, nextCode) => {
          client.linkPartyButton(code, nextCode).catch(error => console.warn(error))
        },
        onClaim: () => claim(true),
        onFinish: result => {
          client.finishPartyGame(result).catch(error => {
            console.warn(error)
            clearTimeout(retryTimer)
            retryTimer = setTimeout(sync, RETRY_MS)
          })
        },
      })
      sync()
    }).catch(error => {
      console.error(error)
      if (active) {
        setFailed(true)
      }
    })

    return () => {
      active = false
      clearTimeout(retryTimer)
      unsubscribe()
      party?.destroy()
    }
  }, [])

  return (
    <>
      <div ref={rootRef} className="party" />
      {failed && (
        <div className="fixed inset-0 flex items-center justify-center text-2xl">Не удалось загрузить игры, обновите страницу</div>
      )}
    </>
  )
}
