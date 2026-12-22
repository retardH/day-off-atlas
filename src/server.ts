import '../instrument.server.mjs'
import { wrapFetchWithSentry } from '@sentry/tanstackstart-react'
import handler, { createServerEntry } from '@tanstack/react-start/server-entry'

export default createServerEntry(
  wrapFetchWithSentry({
    async fetch(request: Request) {
      const response = await handler.fetch(request)
      if (
        process.env.VERCEL_ENV !== 'preview' ||
        !response.headers.get('content-type')?.startsWith('text/html')
      ) {
        return response
      }

      const headers = new Headers(response.headers)
      headers.set('X-Robots-Tag', 'noindex')
      return new Response(response.body, { status: response.status, headers })
    },
  }),
)
