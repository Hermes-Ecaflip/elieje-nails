import { useCallback, useEffect, useState } from 'react'
import { addDays, addMonths, dayIn, daysBetween, monthEnd } from '../../lib/dates'
import type { AvailableDay } from '../../lib/reservation'

interface Options {
  /** Busca os dias do período. Precisa ser estável entre renderizações. */
  load: (from: string, to: string, signal: AbortSignal) => Promise<AvailableDay[]>
  /** Muda quando o que se procura muda (outros serviços). Vazio: nada a buscar ainda. */
  subject: string
  timezone: string
  maxDays: number
}

export type PickerDay = AvailableDay | { day: string; status: 'loading'; slots: string[] }

/** Calendário de um mês por vez, com o dia e o horário escolhidos. */
export function usePicker({ load, subject, timezone, maxDays }: Options) {
  const [today] = useState(() => dayIn(timezone))
  const last = addDays(today, maxDays)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{ key: string; days: AvailableDay[] | null } | null>(null)
  const [picked, setPicked] = useState<{ day: string; slot: string | null; subject: string } | null>(null)

  const from = month === today.slice(0, 7) ? today : `${month}-01`
  const to = monthEnd(month) < last ? monthEnd(month) : last
  const key = [subject, from, to, version].join('|')

  useEffect(() => {
    if (!subject) return
    const controller = new AbortController()
    load(from, to, controller.signal).then(
      (days) => { if (!controller.signal.aborted) setResult({ key, days }) },
      (error: unknown) => {
        if (controller.signal.aborted) return
        console.error('Falha ao buscar horários:', error)
        setResult({ key, days: null })
      },
    )
    return () => controller.abort()
  }, [load, subject, from, to, key])

  const current = result?.key === key ? result : null
  const days: PickerDay[] = current?.days ?? daysBetween(from, to).map((day) => ({ day, status: 'loading' as const, slots: [] }))
  const reload = useCallback(() => { setVersion((n) => n + 1); setPicked((p) => p && { ...p, slot: null }) }, [])

  return {
    month, days, reload, timezone,
    loading: !current,
    failed: current !== null && current.days === null,
    previous: month > today.slice(0, 7) ? () => setMonth(addMonths(month, -1)) : null,
    next: month < last.slice(0, 7) ? () => setMonth(addMonths(month, 1)) : null,
    day: picked?.day ?? null,
    // Outros serviços mudam a duração: o dia continua, mas o horário precisa ser escolhido de novo.
    slot: picked?.subject === subject ? picked.slot : null,
    pickDay: (day: string) => setPicked({ day, slot: null, subject }),
    pickSlot: (slot: string) => setPicked((p) => p && { ...p, slot, subject }),
  }
}
export type PickerState = ReturnType<typeof usePicker>
