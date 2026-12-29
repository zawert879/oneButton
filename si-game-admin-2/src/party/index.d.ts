import type { PartyState, RequestFinishPartyGame } from '@/types'

export type PartyStageOwner = 'mine' | 'free' | 'other'

export type PartyOptions = {
  onPress: (code: string) => void
  onLink: (code: string, nextCode: string) => void
  onFinish: (result: Omit<RequestFinishPartyGame, 'stageId'>) => void
  onClaim: () => void
}

export type Party = {
  setState: (state: PartyState, owner: PartyStageOwner, betEndsAt: number | null) => void
  destroy: () => void
}

export function createParty(root: HTMLElement, options: PartyOptions): Party
