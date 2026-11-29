// Thumbnails of job photos. Each image is fetched through the permission-checked
// /api/photos/<id>/file endpoint (the session cookie goes with it).
import { useTranslation } from 'react-i18next'

import { apiUrl } from '../api/client.js'

export default function PhotoGrid({ photos, areaName, onDelete, deleting }) {
  const { t } = useTranslation()
  if (!photos?.length) return null
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {photos.map((photo, index) => (
        <li key={photo.id} className="flex flex-col gap-1">
          <a href={apiUrl(photo.url)} target="_blank" rel="noreferrer" className="focus-ring block">
            <img
              src={apiUrl(photo.url)}
              alt={
                photo.caption ||
                t('photos.alt', { area: areaName || t('photos.general'), number: index + 1 })
              }
              loading="lazy"
              className="aspect-square w-full max-w-full bg-surface object-cover"
            />
          </a>
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(photo.id)}
              disabled={deleting}
              className="focus-ring min-h-11 text-left text-xs tracking-label text-muted uppercase hover:text-danger disabled:opacity-50"
            >
              {t('photos.delete')}
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
