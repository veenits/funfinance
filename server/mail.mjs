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
    if (!res.ok) throw sendFailed()
  } catch (error) {
    if (error?.code === 'send_failed') throw error
    throw sendFailed()
  }
}

function sendFailed() {
  const error = new Error('send_failed')
  error.code = 'send_failed'
  return error
}
