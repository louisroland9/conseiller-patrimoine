/** Couleur catégorielle fixe par classe (suit l'entité, jamais le rang). */
const SLOTS = ['--s1', '--s2', '--s3', '--s4', '--s5', '--s6', '--s7', '--s8']

export function couleurClasse(classes: string[], classe: string): string {
  const i = classes.indexOf(classe)
  return i >= 0 && i < SLOTS.length ? `var(${SLOTS[i]})` : 'var(--text-2)'
}
