'use client'

import { useId, useState } from 'react'
import { Popover } from '@base-ui/react/popover'
import { buildCategoryOptionGroups, type Category, type CategoryOption } from '@/lib/categoryUtils'

const optionClass = 'flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary aria-pressed:bg-primary/10 aria-pressed:font-bold aria-pressed:text-primary'

export function TransactionCategoryPicker({ id, categories, options, value, onChange }: {
  id: string
  categories: Category[]
  options: CategoryOption[]
  value: string
  onChange: (id: string) => void
}) {
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null)
  const groupListId = useId()
  const groups = buildCategoryOptionGroups(categories, options)
  const selected = options.find(option => option.id === value)

  function renderOption(option: CategoryOption) {
    const active = option.id === value
    return (
      <Popover.Close type="button" onClick={() => onChange(option.id)} aria-pressed={active} className={optionClass}>
        <span className="min-w-0 break-words">{option.label}</span>
        {active && <span aria-hidden="true" className="material-symbols-outlined shrink-0 text-base">check</span>}
      </Popover.Close>
    )
  }

  return (
    <Popover.Root onOpenChange={open => { if (!open) setExpandedGroup(null) }}>
      <Popover.Trigger
        id={id}
        type="button"
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white px-4 py-3.5 text-left text-xs font-bold text-gray-800 shadow-sm focus-visible:outline-2 focus-visible:outline-primary md:text-sm dark:border-border dark:bg-card dark:text-foreground"
      >
        <span className="min-w-0 break-words">{selected?.label ?? 'Selecionar categoria'}</span>
        <span aria-hidden="true" className="material-symbols-outlined shrink-0 text-base text-muted-foreground">arrow_drop_down</span>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner align="start" sideOffset={6} className="z-[10000] w-[var(--anchor-width)]">
          <Popover.Popup aria-label="Selecionar categoria" className="max-h-[min(20rem,var(--available-height))] overflow-y-auto overscroll-contain rounded-xl border border-border bg-card p-1 text-card-foreground shadow-xl">
            <ul className="divide-y divide-border/60">
              {groups.map((group, index) => {
                const expanded = expandedGroup === group.id
                const listId = groupListId + '-' + index
                const expandable = group.children.length > 0
                const toggle = () => setExpandedGroup(current => current === group.id ? null : group.id)
                const arrow = <span aria-hidden="true" className="material-symbols-outlined shrink-0 text-lg">{expanded ? 'expand_less' : 'expand_more'}</span>
                return (
                  <li key={group.id} className="py-0.5">
                    <div className="flex items-center gap-1">
                      {group.option ? (
                        <>
                          {renderOption(group.option)}
                          {expandable && (
                            <button type="button" aria-expanded={expanded} aria-controls={listId} aria-label={(expanded ? 'Fechar subcategorias de ' : 'Abrir subcategorias de ') + group.label} onClick={toggle} className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
                              {arrow}
                            </button>
                          )}
                        </>
                      ) : (
                        <button type="button" aria-expanded={expanded} aria-controls={listId} onClick={toggle} className={optionClass}>
                          <span className="min-w-0 break-words font-medium">{group.label}</span>
                          {arrow}
                        </button>
                      )}
                    </div>
                    {expandable && (
                      <ul id={listId} hidden={!expanded} aria-label={'Subcategorias de ' + group.label} className="ml-3 border-l border-border pl-2">
                        {group.children.map(child => <li key={child.id}>{renderOption(child)}</li>)}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
