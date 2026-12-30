/**
 * The last user turn of a conversation, rebuilt as the content blocks
 * `sendAgentMessage` takes, for `retryLastAgentTurn` (LazyBirds fork).
 * `userIdx` is where the conversation is truncated before the re-send, so the
 * failed reply and any half-written tool state go away with it.
 */
import type { AiUserContentBlock } from '@core/ai'
import type { AgentMessage } from './types'
import type { AgentSlice } from './agentSliceTypes'

/**
 * Retry the last user turn: truncate the conversation before it (the failed
 * reply and any half-written tool state go with it) and re-send the same
 * content as a clean attempt. Refused while a turn or a switch is in flight.
 */
export function retryLastAgentTurn(
  state: Pick<AgentSlice, 'agentMessages' | 'sendAgentMessage' | 'isAgentStreaming' | 'isAgentConversationPending' | 'isAgentProviderPending'>,
  truncateBefore: (userIdx: number) => void,
): Promise<{ accepted: boolean }> {
  if (state.isAgentStreaming || state.isAgentConversationPending || state.isAgentProviderPending) {
    return Promise.resolve({ accepted: false })
  }
  const turn = lastUserTurn(state.agentMessages)
  if (!turn) return Promise.resolve({ accepted: false })
  truncateBefore(turn.userIdx)
  return state.sendAgentMessage(turn.content)
}

function lastUserTurn(
  messages: readonly AgentMessage[],
): { userIdx: number; content: AiUserContentBlock[] } | null {
  let userIdx = -1
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'user') { userIdx = i; break }
  }
  if (userIdx === -1) return null
  const content: AiUserContentBlock[] = []
  for (const block of messages[userIdx].blocks) {
    if (block.kind === 'image') {
      const comma = block.src.indexOf(',')
      content.push({
        kind: 'image',
        mimeType: block.mimeType,
        data: comma === -1 ? '' : block.src.slice(comma + 1),
      })
    } else if (block.kind === 'text') {
      content.push({ kind: 'text', text: block.text })
    }
  }
  return content.length === 0 ? null : { userIdx, content }
}
