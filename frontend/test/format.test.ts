import { describe, expect, it } from 'vitest'
import { fullName, initials, fitSegments, joinSegments, nameParts } from '../src/lib/format.ts'
import type { PersonSummary } from '../../shared/types.ts'

const person = (o: Partial<PersonSummary>): PersonSummary =>
  ({ id: 'x', gender: 'U', firstName: '', lastName: '', parents: [], spouses: [], children: [], ...o })

describe('nameParts', () => {
  it('setzt den Rufnamen innerhalb der Vornamen kursiv', () => {
    const n = nameParts(person({ firstName: 'Johann Georg', callName: 'Georg', lastName: 'Muster' }))
    expect(n.given).toEqual([{ text: 'Johann', italic: false }, { text: 'Georg', italic: true }])
    expect(joinSegments(n.given)).toEqual([{ text: 'Johann', italic: false }, { text: ' Georg', italic: true }])
  })
  it('hängt Spitznamen kursiv an, ohne Wiederholung', () => {
    const n = nameParts(person({ firstName: 'Heinrich', callName: 'Heini', nickName: 'heini', lastName: 'Muster' }))
    expect(n.given).toEqual([{ text: 'Heinrich', italic: false }, { text: 'Heini', italic: true }])
  })
  it('nennt den Geburtsnamen', () => {
    const p = person({ firstName: 'Margarete', lastName: 'Brandt', birthName: 'Muster' })
    expect(nameParts(p).birth).toBe('geb. Muster')
    expect(fullName(p)).toBe('Margarete Brandt (geb. Muster)')
  })
  it('anonymisiert und leer', () => {
    expect(fullName(person({ anonymized: true, firstName: 'X' }))).toBe('Lebende Person')
    expect(fullName(person({}))).toBe('Unbekannt')
  })
  it('Initialen bevorzugen den Rufnamen', () => {
    expect(initials(person({ firstName: 'Johann Georg', callName: 'Georg', lastName: 'Muster' }))).toBe('GM')
  })
})

describe('fitSegments', () => {
  const len = (s: { text: string }) => s.text.length
  it('kürzt über Segmentgrenzen', () => {
    const s = [{ text: 'Johann' }, { text: ' Georg', italic: true }]
    expect(fitSegments(s, 20, len)).toEqual(s)
    expect(fitSegments(s, 9, len)).toEqual([{ text: 'Johann' }, { text: ' G…', italic: true }])
    expect(fitSegments(s, 6, len)).toEqual([{ text: 'Johann…' }])
  })
})
