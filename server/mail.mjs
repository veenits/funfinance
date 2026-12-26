export async function sendLoginCode({ apiKey, from, to, code, fetchImpl = fetch }) {
  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: 'Your Fun Finance code',
        html: `Your Fun Finance sign-in code is <strong>${code}</strong>. It expires in 10 minutes.`,
        text: `Your Fun Finance sign-in code is ${code}. It expires in 10 minutes.\n\nIf you did not ask for this, you can ignore this email.\n`,
      }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) {
      let detail = {}
      try { detail = await res.json() } catch { /* keep the status if the body is not JSON */ }
      console.error(JSON.stringify({
        source: 'resend',
        status: res.status,
        name: detail?.name || '',
        message: detail?.message || '',
      }))
      throw res.status === 422 ? recipientRejected() : sendFailed()
    }
  } catch (error) {
    if (error?.code === 'send_failed' || error?.code === 'recipient_rejected') throw error
    throw sendFailed()
  }
}

function sendFailed() {
  const error = new Error('send_failed')
  error.code = 'send_failed'
  return error
}

function recipientRejected() {
  const error = new Error('recipient_rejected')
  error.code = 'recipient_rejected'
  return error
}
