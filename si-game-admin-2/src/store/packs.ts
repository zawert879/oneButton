import { create } from "zustand"
import { apiFetch } from "@/utils/api"
import type { PackInfo, PackIntegrity } from "@/types"

const parsePack = (value: unknown): PackInfo | null => {
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const { name, file, isBroken } = value as Record<string, unknown>
  if (typeof file !== 'string' || typeof name !== 'string') {
    return null
  }
  return { name, file, isBroken: isBroken === true }
}

const parseNames = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((name): name is string => typeof name === 'string') : []

const fetchIntegrity = async (file: string): Promise<PackIntegrity | null> => {
  try {
    const response = await apiFetch(`/api/packs/integrity?file=${encodeURIComponent(file)}`)
    const { total, missing, damaged, changed } = await response.json() as Record<string, unknown>
    return {
      total: typeof total === 'number' ? total : 0,
      missing: parseNames(missing),
      damaged: parseNames(damaged),
      changed: parseNames(changed),
    }
  } catch {
    return null
  }
}

let checkRun = 0

interface PacksState {
  packs: PackInfo[]
  integrity: Record<string, PackIntegrity | null>

  fetchPacks: () => Promise<void>
  checkPacks: () => Promise<void>
  removePack: (file: string) => Promise<void>
}

const usePacksStore = create<PacksState>()((set, get) => ({
  packs: [],
  integrity: {},
  fetchPacks: async () => {
    const response = await apiFetch('/api/packs')
    const packs: unknown = await response.json()
    set({
      packs: Array.isArray(packs) ? packs.map(parsePack).filter((pack): pack is PackInfo => pack !== null) : [],
    })
    void get().checkPacks()
  },
  checkPacks: async () => {
    checkRun += 1
    const run = checkRun
    for (const { file, isBroken } of get().packs) {
      const result = isBroken ? null : await fetchIntegrity(file)
      if (run !== checkRun) {
        return
      }
      set((state) => ({ integrity: { ...state.integrity, [file]: result } }))
    }
  },
  removePack: async (file) => {
    await apiFetch(`/api/packs?file=${encodeURIComponent(file)}`, { method: 'DELETE' }, { admin: true })
    await get().fetchPacks()
  },
}))

export default usePacksStore
