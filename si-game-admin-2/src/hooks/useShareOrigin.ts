import { useEffect, useState } from "react"
import { apiFetch } from "@/utils/api"

const REFRESH_MS = 10_000
const LOOPBACK_HOST = /^(localhost|127(\.\d+){3}|\[::1\])$/
const HOST_PARAM = "host"

export type ShareOrigin = { status: 'loading' | 'offline', origin: null } | { status: 'ready', origin: string }

const originFor = (address: string): string => {
  const { protocol, port } = window.location
  return `${protocol}//${address}${port && `:${port}`}`
}

const loadAddresses = async (): Promise<string[]> => {
  const response = await apiFetch('/api/addresses')
  return await response.json() as string[]
}

export const useShareOrigin = (): ShareOrigin => {
  const [share, setShare] = useState<ShareOrigin>({ status: 'loading', origin: null })

  useEffect(() => {
    if (!LOOPBACK_HOST.test(window.location.hostname)) {
      setShare({ status: 'ready', origin: window.location.origin })
      return
    }

    let active = true
    const preferred = new URLSearchParams(window.location.search).get(HOST_PARAM)
    const update = async () => {
      try {
        const addresses = await loadAddresses()
        const address = addresses.find(item => item === preferred) ?? addresses[0]
        if (active) {
          setShare(address ? { status: 'ready', origin: originFor(address) } : { status: 'offline', origin: null })
        }
      } catch (error) {
        console.warn(error)
      }
    }

    void update()
    const timer = setInterval(() => { void update() }, REFRESH_MS)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [])

  return share
}
