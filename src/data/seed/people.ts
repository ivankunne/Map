import type { Rng } from './random'

const FIRST_NAMES = [
  'Sanne', 'Daan', 'Emma', 'Lars', 'Noor', 'Jesse', 'Fleur', 'Thijs', 'Lotte', 'Ruben',
  'Ingrid', 'Henrik', 'Maja', 'Sindre', 'Astrid', 'Jonas', 'Ida', 'Mats', 'Sofie', 'Erik',
  'Amira', 'Yusuf', 'Leila', 'Omar', 'Priya', 'Arjun', 'Mei', 'Kenji', 'Ana', 'Mateo',
  'Chloé', 'Lucas', 'Hannah', 'Felix', 'Zara', 'Noah', 'Elena', 'Tomás', 'Aisha', 'Kofi',
] as const

const LAST_NAMES = [
  'de Vries', 'Jansen', 'Bakker', 'Visser', 'Smit', 'Meijer', 'de Boer', 'Mulder', 'Bos', 'Vos',
  'Hansen', 'Johansen', 'Olsen', 'Larsen', 'Berg', 'Haugen', 'Lie', 'Dahl', 'Moen', 'Strand',
  'El Amrani', 'Yilmaz', 'Haddad', 'Patel', 'Sharma', 'Chen', 'Tanaka', 'Silva', 'García', 'Martin',
  'Schmidt', 'Weber', 'Novak', 'Kowalski', 'Mensah', 'Okafor', 'Rossi', 'Dubois', 'Andersen', 'Nilsen',
] as const

/** Hands out unique, realistic employee names in a deterministic order. */
export function createPeoplePool(rng: Rng) {
  const used = new Set<string>()
  return {
    next(): string {
      for (let attempt = 0; attempt < 200; attempt++) {
        const name = `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`
        if (!used.has(name)) {
          used.add(name)
          return name
        }
      }
      throw new Error('People pool exhausted')
    },
  }
}
