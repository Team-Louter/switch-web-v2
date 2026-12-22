import { queryOptions } from '@tanstack/react-query'

import { getLinkPreview } from '../api/getLinkPreview'

const MAX_CONCURRENT_PREVIEWS = 3
const pendingPreviews = new Set<() => void>()
let activePreviews = 0

function waitForPreviewSlot(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted()

    const start = () => {
      pendingPreviews.delete(start)
      signal.removeEventListener('abort', cancel)
      activePreviews += 1
      resolve()
    }
    const cancel = () => {
      pendingPreviews.delete(start)
      reject(signal.reason)
    }

    if (activePreviews < MAX_CONCURRENT_PREVIEWS) {
      start()
    } else {
      pendingPreviews.add(start)
      signal.addEventListener('abort', cancel, { once: true })
    }
  })
}

async function loadLinkPreview(url: string, signal: AbortSignal) {
  await waitForPreviewSlot(signal)

  try {
    return await getLinkPreview({ url, signal })
  } finally {
    activePreviews -= 1
    pendingPreviews.values().next().value?.()
  }
}

export function communityLinkPreviewOptions(url: string) {
  return queryOptions({
    queryKey: ['community', 'link-preview', url] as const,
    queryFn: ({ signal }) => loadLinkPreview(url, signal),
    staleTime: 5 * 60_000,
    retry: false,
    retryOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
