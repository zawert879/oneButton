import { useEffect } from "react"
import { client } from "@/client"
import { isNextKey, isShortcut } from "./useKeyPress"

const isIgnored = (event: KeyboardEvent): boolean => isShortcut(event) || isNextKey(event.code, event.key)

export const useKeySearchInput = () => {
  useEffect(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (isIgnored(event)) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) {
        client.keyPress(event.key, event.code)
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (!isIgnored(event)) {
        event.preventDefault()
      }
    }

    window.addEventListener("keydown", onKeyDown, { capture: true })
    window.addEventListener("keyup", onKeyUp, { capture: true })
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true })
      window.removeEventListener("keyup", onKeyUp, { capture: true })
    }
  }, [])
}
