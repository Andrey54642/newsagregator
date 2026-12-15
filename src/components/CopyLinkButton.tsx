'use client'

import { useState } from 'react'

export default function CopyLinkButton() {
  const [copied, setCopied] = useState(false)

  return (
    <button
      type="button"
      className="secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href)
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        } catch {
          // буфер обмена недоступен — ничего не делаем
        }
      }}
    >
      {copied ? 'Ссылка скопирована' : 'Скопировать ссылку'}
    </button>
  )
}
