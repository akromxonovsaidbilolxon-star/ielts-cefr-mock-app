import { useEffect, useRef, useState } from 'react';
import { getFileUrl, putFile, deleteFile } from '../lib/db';
import { formatBytes, uid } from '../lib/format';
import type { FileMeta } from '../lib/types';
import { DocIcon, EyeIcon, TrashIcon, UploadIcon } from './Icons';

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

export function FileField({
  label,
  value,
  onChange,
  accept = 'image/*,application/pdf',
  hint,
  required,
}: {
  label: string;
  value: FileMeta | null;
  onChange: (meta: FileMeta | null) => void;
  accept?: string;
  hint?: string;
  required?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (value) {
      getFileUrl(value.id).then((url) => {
        if (active) setPreviewUrl(url);
      });
    } else {
      setPreviewUrl(null);
    }
    return () => {
      active = false;
    };
  }, [value]);

  async function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError(null);

    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf';
    if (!isImage && !isPdf) {
      setError('Please upload an image (JPG/PNG) or a PDF.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`File is too large (${formatBytes(file.size)}). Max is 15 MB.`);
      return;
    }

    setBusy(true);
    try {
      // Replace any previous file to avoid orphaned blobs.
      if (value) await deleteFile(value.id);
      const id = uid();
      await putFile(id, file);
      onChange({ id, name: file.name, type: file.type, size: file.size });
    } catch {
      setError('Could not save the file. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    if (value) await deleteFile(value.id);
    onChange(null);
  }

  const isImage = value?.type.startsWith('image/');

  return (
    <div className="filefield">
      <span className="field__label">
        {label}
        {required && <span className="field__req">*</span>}
      </span>

      {!value ? (
        <button
          type="button"
          className="dropzone"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          <UploadIcon width={22} height={22} />
          <span>{busy ? 'Saving…' : 'Click to upload'}</span>
          <small>JPG, PNG or PDF · up to 15 MB</small>
        </button>
      ) : (
        <div className="filecard">
          <div className="filecard__thumb">
            {isImage && previewUrl ? (
              <img src={previewUrl} alt={value.name} />
            ) : (
              <DocIcon width={26} height={26} />
            )}
          </div>
          <div className="filecard__meta">
            <span className="filecard__name">{value.name}</span>
            <span className="filecard__size">{formatBytes(value.size)}</span>
            <div className="filecard__actions">
              {previewUrl && (
                <a
                  className="btn btn--ghost btn--sm"
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <EyeIcon width={15} height={15} /> View
                </a>
              )}
              <button
                type="button"
                className="btn btn--ghost btn--sm btn--danger"
                onClick={handleRemove}
              >
                <TrashIcon width={15} height={15} /> Remove
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = '';
        }}
      />
      {hint && !error && <span className="field__hint">{hint}</span>}
      {error && <span className="field__error">{error}</span>}
    </div>
  );
}
