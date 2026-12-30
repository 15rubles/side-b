const table = 'recordings'

export function wireMixer(audio: HTMLAudioElement) {
  const context = new AudioContext()
  const bass = context.createBiquadFilter()
  bass.type = 'lowshelf'
  bass.frequency.value = 180
  const treble = context.createBiquadFilter()
  treble.type = 'highshelf'
  treble.frequency.value = 3600
  const balance = context.createStereoPanner()
  context
    .createMediaElementSource(audio)
    .connect(bass)
    .connect(treble)
    .connect(balance)
    .connect(context.destination)
  return { context, bass, treble, balance }
}

function library() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('side-b-audio', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(table)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function recording(key: string, file?: File | null) {
  const db = await library()
  try {
    return await new Promise<File | undefined>((resolve, reject) => {
      const tx = db.transaction(table, file === undefined ? 'readonly' : 'readwrite')
      const store = tx.objectStore(table)
      const read = file === undefined ? store.get(key) : undefined
      if (file) store.put(file, key)
      if (file === null) store.delete(key)
      tx.oncomplete = () => resolve(read?.result)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
