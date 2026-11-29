// One area (room, elevation, component) of the intake form with its scope items.
// The parent IntakePage owns the data; this component only shows it and reports changes.
import { useTranslation } from 'react-i18next'

import { SHEENS } from '../intakeForm.js'
import Field from './Field.jsx'

const SMALL_BUTTON =
  'focus-ring inline-flex min-h-11 items-center px-2 text-xs tracking-label text-muted uppercase hover:text-danger'

export default function AreaFields({
  area,
  number,
  locked,
  canRemove,
  onChange,
  onRemove,
  onAddItem,
  onItemChange,
  onRemoveItem,
  children,
}) {
  const { t } = useTranslation()

  return (
    <div>
      <div className="flex items-end gap-4">
        <Field
          label={t('intake.area', { number })}
          name="area_name"
          placeholder={t('intake.areaPlaceholder')}
          className="flex-1"
          value={area.name}
          disabled={locked}
          onChange={(event) => onChange({ name: event.target.value })}
        />
        {canRemove && !locked && (
          <button type="button" onClick={onRemove} className={SMALL_BUTTON}>
            {t('intake.remove')}
          </button>
        )}
      </div>

      {area.scope_items.map((item, itemIndex) => {
        const set = (field) => (event) =>
          onItemChange(item.key, {
            [field]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
          })
        const sheenIsCustom = item.sheen && !SHEENS.includes(item.sheen)
        return (
          <fieldset
            key={item.key}
            disabled={locked}
            className="mt-8 grid gap-x-8 gap-y-6 border-l border-line pl-5 sm:grid-cols-2 sm:pl-8"
          >
            <legend className="mb-4 text-xs tracking-label text-muted uppercase">
              {t('intake.scopeItem', { number: itemIndex + 1 })}
            </legend>
            <Field
              label={t('intake.description')}
              name="description"
              placeholder={t('intake.descriptionPlaceholder')}
              className="sm:col-span-2"
              value={item.description}
              onChange={set('description')}
            />
            <Field label={t('intake.prep')} name="prep" value={item.prep} onChange={set('prep')} />
            <Field
              label={t('intake.products')}
              name="products"
              value={item.products}
              onChange={set('products')}
            />
            <Field
              label={t('intake.color')}
              name="color"
              value={item.color}
              onChange={set('color')}
            />
            <Field
              label={t('intake.sheen')}
              name="sheen"
              as="select"
              value={item.sheen}
              onChange={set('sheen')}
            >
              <option value="">{t('intake.select')}</option>
              {SHEENS.map((sheen) => (
                <option key={sheen} value={sheen}>
                  {t(`sheen.${sheen}`)}
                </option>
              ))}
              {sheenIsCustom && <option value={item.sheen}>{item.sheen}</option>}
            </Field>
            <Field
              label={t('intake.dimensions')}
              name="dimensions"
              placeholder={t('intake.dimensionsPlaceholder')}
              value={item.dimensions}
              onChange={set('dimensions')}
            />
            <div className="grid grid-cols-2 gap-6">
              <Field
                label={t('intake.quantity')}
                name="quantity"
                inputMode="decimal"
                value={item.quantity}
                onChange={set('quantity')}
              />
              <Field
                label={t('intake.unit')}
                name="unit"
                placeholder={t('intake.unitPlaceholder')}
                value={item.unit}
                onChange={set('unit')}
              />
            </div>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                name="included"
                checked={item.included}
                onChange={set('included')}
                className="size-4 accent-ink"
              />
              {t('intake.included')}
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                name="optional"
                checked={item.optional}
                onChange={set('optional')}
                className="size-4 accent-ink"
              />
              {t('intake.optional')}
            </label>
            {area.scope_items.length > 1 && (
              <button
                type="button"
                onClick={() => onRemoveItem(item.key)}
                className={`${SMALL_BUTTON} sm:col-span-2`}
              >
                {t('intake.removeItem')}
              </button>
            )}
          </fieldset>
        )
      })}

      {!locked && (
        <button
          type="button"
          onClick={onAddItem}
          className="focus-ring mt-4 ml-5 inline-flex min-h-11 items-center text-xs tracking-label uppercase underline-offset-4 hover:underline sm:ml-8"
        >
          {t('intake.addItem')}
        </button>
      )}

      {children && <div className="mt-6 ml-5 flex flex-col gap-4 sm:ml-8">{children}</div>}
    </div>
  )
}
