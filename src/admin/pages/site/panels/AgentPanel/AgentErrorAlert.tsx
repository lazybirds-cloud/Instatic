/**
 * The agent panel's error banner (LazyBirds fork): friendly PT-BR copy for the
 * transport-class failures the panel sees, plus a retry of the last turn.
 * Unknown errors pass through untouched.
 */
import { Alert } from '@ui/components/Alert'
import { Button } from '@ui/components/Button'
import { useAgentStore } from '@admin/ai/useAgentStore'

const ERROR_COPY: Array<[RegExp, string]> = [
  [/socket connection was closed|econnreset|stream error/i, 'A conexão com o servidor caiu no meio do turno. O processo continua no servidor — recarregue para ver o resultado.'],
  [/gateway timeout|504|upstream request timeout/i, 'Tempo esgotado no gateway (turno longo). Aumente o limite ou tente pedidos menores em sequência.'],
  [/timed out|timeout/i, 'Tempo esgotado esperando o modelo. Tente de novo.'],
  [/no ai provider/i, 'Nenhum provedor de IA configurado.'],
]

function agentErrorCopy(raw: string): string {
  for (const [pattern, copy] of ERROR_COPY) {
    if (pattern.test(raw)) return copy
  }
  return raw
}

export function AgentErrorAlert({ error, canRetry }: { error: string; canRetry: boolean }) {
  const retryLastAgentTurn = useAgentStore((s) => s.retryLastAgentTurn)
  return (
    <Alert
      tone="danger"
      data-testid="agent-error-alert"
      action={canRetry && (
        <Button
          variant="ghost"
          size="xs"
          onClick={() => { void retryLastAgentTurn() }}
          data-testid="agent-retry-button"
        >
          Tentar de novo
        </Button>
      )}
    >
      {agentErrorCopy(error)}
    </Alert>
  )
}
