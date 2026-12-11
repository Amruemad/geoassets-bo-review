import { useRef } from 'react';
import { Icon } from '../../components/Icon';
import { useT } from '../../useT';
import { PHOTO_MAX } from './rules';

export interface SavedPhoto {
  id: number;
  url: string;
}
export interface NewPhoto {
  key: number;
  file: File;
  url: string;
}

interface Props {
  saved: SavedPhoto[];
  added: NewPhoto[];
  /** A refused file: the message key and the file name (US-012 AC4). */
  refused: { code: string; name: string } | null;
  onAdd: (files: File[]) => void;
  onRemoveSaved: (id: number) => void;
  onRemoveNew: (key: number) => void;
}

// One to three photos (US-012). The picker is the phone's own: it offers the camera and the gallery.
export function PhotoSlots({ saved, added, refused, onAdd, onRemoveSaved, onRemoveNew }: Props) {
  const { t } = useT();
  const input = useRef<HTMLInputElement>(null);
  const count = saved.length + added.length;
  let position = 0;
  const label = () => t('photo.remove', { i: ++position });
  return (
    <>
      <div className="fm-photos" data-test="photo-list">
        {saved.map((p) => (
          <div className="fm-slot" key={`s${p.id}`} data-test="photo-slot">
            <img src={p.url} alt="" />
            <button type="button" className="btn ic fm-rm" aria-label={label()} data-test="photo-remove" onClick={() => onRemoveSaved(p.id)}>
              <Icon name="ph-x" />
            </button>
          </div>
        ))}
        {added.map((p) => (
          <div className="fm-slot" key={`n${p.key}`} data-test="photo-slot">
            <img src={p.url} alt="" />
            <button type="button" className="btn ic fm-rm" aria-label={label()} data-test="photo-remove" onClick={() => onRemoveNew(p.key)}>
              <Icon name="ph-x" />
            </button>
          </div>
        ))}
        {count < PHOTO_MAX && (
          <button type="button" className="fm-slot add" data-test="photo-add" onClick={() => input.current?.click()}>
            <Icon name="ph-camera" />
            <span>{t('action.add_photo')}</span>
            <span className="opt-l">{t('photo.count', { i: count + 1, n: PHOTO_MAX })}</span>
          </button>
        )}
      </div>
      {refused && (
        <p className="ferr" role="alert" data-test="state-error">
          <Icon name="ph-warning-circle" />
          <span>
            <bdi dir="ltr">{refused.name}</bdi> {t(refused.code)}
          </span>
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png"
        multiple
        hidden
        data-test="photo-input"
        aria-label={t('action.add_photo')}
        onChange={(e) => {
          onAdd(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
    </>
  );
}
