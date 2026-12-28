import { execute } from './engine.mjs'
self.onmessage = async ({ data: { book, previous } }) => {
  try {
    const run = await execute(book, { previous, onProgress: (id) => postMessage({ id }) })
    postMessage({ run })
  } catch (error) {
    postMessage({ error: error.message })
  }
}
