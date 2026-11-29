// The signed scope of a work order, grouped by area, plus exclusions.
// Prices appear only when the server sent them (office staff); employees, subcontractors and
// customers get the same list without any price fields.
import { useTranslation } from 'react-i18next'

import { formatMoney } from '../format.js'
import ItemDetails from './ItemDetails.jsx'

export default function WorkOrderScope({ scope, exclusions }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-10">
      {scope.map((group) => (
        <div key={group.area} className="flex flex-col gap-6">
          <h3 className="text-lg font-light">{group.area}</h3>
          {group.items.map((item, index) => (
            <div key={index} className="border-l border-line pl-5 sm:pl-8">
              <div className="flex items-start justify-between gap-4">
                <span>
                  {item.description}
                  {item.optional && (
                    <span className="ml-2 text-xs tracking-label text-muted uppercase">
                      {t('workOrder.chosenOption')}
                    </span>
                  )}
                </span>
                {item.line_total && (
                  <span className="whitespace-nowrap">{formatMoney(item.line_total)}</span>
                )}
              </div>
              <ItemDetails item={item} />
            </div>
          ))}
        </div>
      ))}

      {exclusions?.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-xs font-bold tracking-heading uppercase">
            {t('workOrder.exclusions')}
          </h3>
          <ul className="flex flex-col gap-1 text-sm">
            {exclusions.map((exclusion, index) => (
              <li key={index}>
                {exclusion.area}: {exclusion.description}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
