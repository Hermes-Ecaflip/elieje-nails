import { describe, expect, it } from 'vitest'
import { clock, duration, groupedSchedule, money, phone, totals, upcomingDays, weekdayIn, weekSchedule, whatsappUrl } from '../../src/lib/format'
import { site } from '../fixtures/site'

const plain = (s: string) => s.replace(/\u00a0/g, ' ')

describe('formatação', () => {
  it('mostra dinheiro em reais', () => expect(plain(money(123456))).toBe('R$ 1.234,56'))
  it.each([[45, '45 min'], [60, '1 h'], [150, '2 h 30 min'], [0, '0 min']])('duração de %i minutos', (m, text) => expect(duration(m)).toBe(text))
  it('formata celular, fixo e número estrangeiro', () => {
    expect(phone('+5561999999999')).toBe('(61) 99999-9999')
    expect(phone('+556133334444')).toBe('(61) 3333-4444')
    expect(phone('+351912345678')).toBe('+351912345678')
  })
  it('soma preço e duração', () => expect(totals(site.services.slice(0, 2))).toEqual({ cents: 12500, minutes: 125 }))
  it('monta a mensagem do WhatsApp sem quebrar com caracteres especiais', () => {
    const odd = { ...site.services[0]!, name: 'Pé & mão #1' }
    const url = new URL(whatsappUrl('+5561999999999', [odd]))
    expect(url.origin + url.pathname).toBe('https://wa.me/5561999999999')
    expect(plain(url.searchParams.get('text')!)).toBe('Olá! Gostaria de agendar:\n• Pé & mão #1\nTotal: R$ 45,00, 50 min')
  })
  it('leva a preferência de dia e não inventa total quando falta preço', () => {
    const open = { ...site.services[0]!, price_cents: null, duration_min: null }
    expect(totals([site.services[1]!, open])).toEqual({ cents: null, minutes: null })
    const text = new URL(whatsappUrl('+5561999999999', [open], 'terça-feira, 5 de janeiro, de manhã')).searchParams.get('text')
    expect(text).toBe('Olá! Gostaria de agendar:\n• Manicure clássica\nPreferência: terça-feira, 5 de janeiro, de manhã')
  })
  it('escreve a hora como se fala', () => expect(['09:00', '13:30', '10:00'].map(clock)).toEqual(['09h', '13h30', '10h']))
})

describe('expediente', () => {
  it('começa na segunda, ordena turnos e indica folga', () => {
    const week = weekSchedule([{ weekday: 2, opens: '13:30', closes: '19:00' }, { weekday: 2, opens: '09:00', closes: '12:00' }])
    expect(week.map((d) => d.label)[0]).toBe('Segunda')
    expect(week[0]!.shifts).toEqual([])
    expect(week[1]!.shifts).toEqual(['09h às 12h', '13h30 às 19h'])
  })
  it('agrupa só dias seguidos com o mesmo expediente', () => {
    const day = (weekday: number, closes = '18:00') => ({ weekday, opens: '09:00', closes })
    expect(groupedSchedule([2, 3, 4, 5].map((d) => day(d)).concat(day(6, '15:00')))).toEqual({
      open: [{ label: 'Terça a sexta', shifts: ['09h às 18h'] }, { label: 'Sábado', shifts: ['09h às 15h'] }],
      closed: 'Segunda e domingo',
    })
    expect(groupedSchedule([day(1), day(2), day(4)]).open.map((g) => g.label)).toEqual(['Segunda e terça', 'Quinta'])
    expect(groupedSchedule([0, 1, 2, 3, 4, 5, 6].map((d) => day(d)))).toEqual({ open: [{ label: 'Segunda a domingo', shifts: ['09h às 18h'] }], closed: null })
  })
  it('usa o dia do fuso do salão', () => {
    const now = new Date('2027-01-04T01:00:00Z') // segunda em UTC, ainda domingo em Brasília
    expect(weekdayIn('America/Sao_Paulo', now)).toBe(0)
    expect(weekdayIn('UTC', now)).toBe(1)
  })
  it('oferece os próximos dias no calendário do salão', () => {
    const at = (iso: string) => upcomingDays(site.hours, 'America/Sao_Paulo', 14, new Date(iso))
    // Sexta, 1º de janeiro de 2027, 08h em Brasília.
    const days = at('2027-01-01T11:00:00Z')
    expect(days).toHaveLength(14)
    expect(days[0]).toMatchObject({ iso: '2027-01-01', weekday: 'sex', day: 1, open: true, morning: true, afternoon: true })
    expect(days.filter((d) => !d.open).map((d) => d.iso)).toEqual(['2027-01-03', '2027-01-10'])
    expect(days[4]!.label).toBe('terça-feira, 5 de janeiro')
    // À tarde a manhã de hoje já passou; depois das 19h, hoje não conta mais.
    expect(at('2027-01-01T17:00:00Z')[0]).toMatchObject({ open: true, morning: false, afternoon: true })
    expect(at('2027-01-01T22:30:00Z')[0]).toMatchObject({ iso: '2027-01-01', open: false })
    // Ainda é dia 1º em Brasília quando já é dia 2 em UTC.
    expect(at('2027-01-02T02:00:00Z')[0]!.iso).toBe('2027-01-01')
  })
})
