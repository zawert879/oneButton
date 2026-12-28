import { useEffect, useState } from "react"

export const useWindowFocus = (): boolean => {
  const [focused, setFocused] = useState(true)

  useEffect(() => {
    const update = () => setFocused(document.hasFocus())
    update()
    window.addEventListener("focus", update)
    window.addEventListener("blur", update)
    return () => {
      window.removeEventListener("focus", update)
      window.removeEventListener("blur", update)
    }
  }, [])

  return focused
}
