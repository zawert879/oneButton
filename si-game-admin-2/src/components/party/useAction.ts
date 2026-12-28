import { useCallback, useState } from "react"
import { notifyError } from "@/utils/notify"

export type RunAction = (request: () => Promise<void>, errorTitle: string) => Promise<void>

export const useAction = (): { pending: boolean, run: RunAction } => {
  const [pending, setPending] = useState(false)

  const run = useCallback<RunAction>(async (request, errorTitle) => {
    setPending(true)
    try {
      await request()
    } catch (error) {
      notifyError(error, errorTitle)
    } finally {
      setPending(false)
    }
  }, [])

  return { pending, run }
}
