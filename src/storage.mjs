import { parseNotebook, validateNotebook, notebook, guard } from './schema.mjs'
import { samples } from './samples.mjs'
export const storageKey = 'open-score.workspace'
export const defaults = () => ({ version: 2, selected: 0, books: samples.map(notebook) })
export function restore(text) {
  if (!text) return defaults()
  guard(text.length <= 3200000, 'Workspace exceeds local limits.')
  const data = JSON.parse(text)
  if (data?.version === 1) return { version: 2, selected: 0, books: [parseNotebook(text)] }
  guard(
    data?.version === 2 &&
      Array.isArray(data.books) &&
      data.books.length <= 12 &&
      data.books.length > 0 &&
      Number.isInteger(data.selected) &&
      !!data.books[data.selected],
    'Could not read the saved workspace.',
  )
  data.books.forEach(validateNotebook)
  return { version: 2, selected: data.selected, books: data.books }
}
export function loadWorkspace(storage) {
  const current = storage.getItem(storageKey)
  try {
    const data = restore(current)
    if (current && JSON.parse(current).version === 1) {
      storage.setItem(storageKey + '.v1', current)
      storage.setItem(storageKey, JSON.stringify(data))
    }
    return { data }
  } catch (error) {
    return { data: defaults(), recovery: current, reason: error.message }
  }
}
export function saveWorkspace(storage, data) {
  const encoded = JSON.stringify(data)
  restore(encoded)
  storage.setItem(storageKey, encoded)
}
