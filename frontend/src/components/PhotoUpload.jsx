// Add photos from the camera or the gallery (several at once). No `capture` attribute, so
// phones offer both "Take photo" and "Photo library". The server checks every file is a real image.
import { useMutation } from '@tanstack/react-query'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import { projects } from '../api/client.js'
import { ErrorMessage } from './Feedback.jsx'

export default function PhotoUpload({ projectId, areaId, onUploaded }) {
  const { t } = useTranslation()
  const inputId = useId()

  const upload = useMutation({
    mutationFn: (files) => projects.uploadPhotos(projectId, files, areaId),
    onSuccess: (photos) => onUploaded(photos),
  })

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={inputId}
        className="inline-flex min-h-11 w-fit cursor-pointer items-center border border-ink px-4 text-xs tracking-label uppercase outline-offset-4 outline-ink hover:bg-ink hover:text-white has-[:focus-visible]:outline-2"
      >
        {upload.isPending ? t('photos.uploading') : t('photos.add')}
        <input
          id={inputId}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={upload.isPending}
          onChange={(event) => {
            const files = Array.from(event.target.files || [])
            event.target.value = '' // allow choosing the same file again
            if (files.length) upload.mutate(files)
          }}
        />
      </label>
      <ErrorMessage error={upload.error} />
    </div>
  )
}
