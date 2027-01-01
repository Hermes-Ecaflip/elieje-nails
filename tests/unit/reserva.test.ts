import { describe, expect, it } from 'vitest'
import { addDays, addMonths, calendarFile, dayIn, daysBetween, monthEnd, timeIn, weekday } from '../../src/lib/dates'
import { validPhone } from '../../src/lib/format'
import { isToken, messageFor, newToken, ReservationError } from '../../src/lib/reservation'
import { reservation } from '../fixtures/backend'
import { site } from '../fixtures/site'

describe('calendário', () => {
  it('atravessa meses e anos', () => {
    expect([addMonths('2027-12', 1), addMonths('2027-01', -1)]).toEqual(['2028-01', '2026-12'])
    expect(['2027-02', '2028-02', '2027-04'].map(monthEnd)).toEqual(['2027-02-28', '2028-02-29', '2027-04-30'])
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(daysBetween('2027-02-27', '2027-03-02')).toEqual(['2027-02-27', '2027-02-28', '2027-03-01', '2027-03-02'])
    expect(weekday('2027-01-03')).toBe(0)
  })
  it('usa o fuso do salão, e não o do aparelho', () => {
    expect(dayIn('America/Sao_Paulo', '2027-01-05T01:00:00Z')).toBe('2027-01-04')
    expect([timeIn('America/Sao_Paulo', '2027-01-05T17:00:00+00:00'), timeIn('America/Sao_Paulo', '2027-01-05T12:30:00+00:00')]).toEqual(['14h', '09h30'])
  })
  it('gera o arquivo de calendário sem o link secreto e sem quebrar com pontuação', () => {
    const file = calendarFile(reservation, { ...site.business, address: 'Rua A, 1; fundos\nCasa' }, new Date('2027-01-01T00:00:00Z'))
    expect(file).toContain('DTSTART:20270107T170000Z\r\nDTEND:20270107T193000Z\r\n')
    expect(file).toContain('LOCATION:Rua A\\, 1\\; fundos\\nCasa\r\n')
    expect(file).not.toContain('http')
  })
})

describe('reserva', () => {
  it('aceita telefones como as pessoas escrevem', () => {
    for (const p of ['(61) 91234-5678', '061 91234 5678', '5561912345678', '+55 61 91234-5678', '(61) 3234-5678', '(55) 91234-5678', '+351 912 345 678']) expect(validPhone(p), p).toBe(true)
    for (const p of ['', '91234-5678', '61 1234', 'meu número 61912345678', '(01) 91234-5678']) expect(validPhone(p), p).toBe(false)
  })
  it('gera códigos secretos válidos e diferentes', () => {
    const tokens = Array.from({ length: 200 }, newToken)
    expect(tokens.every(isToken)).toBe(true)
    expect(new Set(tokens).size).toBe(200)
  })
  it('explica os erros previstos e não mostra código interno', () => {
    expect(messageFor(new ReservationError('slot_unavailable'))).toContain('acabou de ser ocupado')
    for (const error of [new ReservationError('codigo_novo'), new Error('x'), null]) expect(messageFor(error)).toContain('tente de novo')
  })
})
