// 360dialog WhatsApp Business API client
// Docs: https://docs.360dialog.com/

const API_URL = 'https://waba.360dialog.io/v1'

const headers = () => ({
  'D360-API-KEY': process.env['WABA_API_KEY'] ?? '',
  'Content-Type': 'application/json',
})

const phoneId = () => process.env['WABA_PHONE_NUMBER_ID'] ?? ''

// ─── Send plain text message ────────────────────────────────────────────────
export async function sendText(to: string, body: string): Promise<void> {
  await send({
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body },
  })
}

// ─── Send interactive buttons (max 3 buttons) ───────────────────────────────
export async function sendButtons(
  to: string,
  body: string,
  buttons: Array<{ id: string; title: string }>
): Promise<void> {
  await send({
    messaging_product: 'whatsapp',
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: body },
      action: {
        buttons: buttons.map((b) => ({
          type: 'reply',
          reply: { id: b.id, title: b.title },
        })),
      },
    },
  })
}

// ─── Send list menu (max 10 rows, grouped into sections) ────────────────────
export async function sendList(
  to: string,
  body: string,
  buttonLabel: string,
  sections: Array<{
    title: string
    rows: Array<{ id: string; title: string; description?: string }>
  }>
): Promise<void> {
  await send({
    messaging_product: 'whatsapp',
    to,
    type: 'interactive',
    interactive: {
      type: 'list',
      body: { text: body },
      action: {
        button: buttonLabel,
        sections,
      },
    },
  })
}

async function send(payload: unknown): Promise<void> {
  try {
    const res = await fetch(`${API_URL}/messages`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const err = await res.text()
      console.error('[WhatsApp] Send failed:', err)
    }
  } catch (err) {
    console.error('[WhatsApp] Network error:', err)
  }
}

// ─── Parse incoming message from 360dialog webhook ─────────────────────────
export interface IncomingMessage {
  from: string          // sender phone: "2637XXXXXXXX"
  type: 'text' | 'interactive' | 'button'
  text?: string         // for text messages
  buttonReplyId?: string  // for button replies
  listReplyId?: string    // for list replies
  listReplyTitle?: string
  timestamp: string
}

export function parseWebhook(body: unknown): IncomingMessage | null {
  try {
    const b = body as {
      entry?: Array<{
        changes?: Array<{
          value?: {
            messages?: Array<{
              from: string
              type: string
              text?: { body: string }
              interactive?: {
                type: string
                button_reply?: { id: string; title: string }
                list_reply?: { id: string; title: string }
              }
              timestamp: string
            }>
          }
        }>
      }>
    }

    const message = b?.entry?.[0]?.changes?.[0]?.value?.messages?.[0]
    if (!message) return null

    const result: IncomingMessage = {
      from: message.from,
      type: message.type as IncomingMessage['type'],
      timestamp: message.timestamp,
    }

    if (message.type === 'text') {
      result.text = message.text?.body?.trim().toLowerCase()
    } else if (message.type === 'interactive') {
      if (message.interactive?.type === 'button_reply') {
        result.buttonReplyId = message.interactive.button_reply?.id
      } else if (message.interactive?.type === 'list_reply') {
        result.listReplyId = message.interactive.list_reply?.id
        result.listReplyTitle = message.interactive.list_reply?.title
      }
    }

    return result
  } catch {
    return null
  }
}
