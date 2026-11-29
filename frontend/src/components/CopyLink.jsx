// A private customer link with a Copy button. Links are shown only once by the server,
// so this box is the moment to copy or send it.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import Button from './Button.jsx'

export default function CopyLink({ url, note }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      setCopied(false) // clipboard blocked: the person can still select the text
    }
  }

  return (
    <div className="flex flex-col gap-3 border border-ink p-4">
      <span className="text-xs tracking-label text-muted uppercase">{note}</span>
      <code className="text-sm break-all">{url}</code>
      <div className="flex items-center gap-4">
        <Button variant="secondary" onClick={copy}>
          {t('common.copyLink')}
        </Button>
        <span role="status" className="text-sm text-muted">
          {copied ? t('common.copied') : ''}
        </span>
      </div>
    </div>
  )
}
