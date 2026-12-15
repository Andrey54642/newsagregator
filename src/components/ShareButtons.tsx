import CopyLinkButton from './CopyLinkButton'

export default function ShareButtons({ title, url }: { title: string; url: string }) {
  const text = encodeURIComponent(title)
  const link = encodeURIComponent(url)

  return (
    <div className="share">
      <span className="share-label">Поделиться:</span>
      <a href={`https://t.me/share/url?url=${link}&text=${text}`} target="_blank" rel="noopener">
        Telegram
      </a>
      <a href={`https://vk.com/share.php?url=${link}&title=${text}`} target="_blank" rel="noopener">
        VK
      </a>
      <a href={`https://wa.me/?text=${text}%20${link}`} target="_blank" rel="noopener">
        WhatsApp
      </a>
      <a href={`https://twitter.com/intent/tweet?url=${link}&text=${text}`} target="_blank" rel="noopener">
        X
      </a>
      <CopyLinkButton />
    </div>
  )
}
