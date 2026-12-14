// Entry storage. Two back ends share one interface:
//  - Firestore (per signed-in user) at users/{uid}/entries/{entryId}
//  - localStorage, used when no Firebase project is configured
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase.js'
import { loadEntries, newId, saveEntries, sortEntries } from './entries.js'

function clean(entry) {
  return {
    type: entry.type,
    amount: entry.amount,
    date: entry.date,
    category: entry.category,
    note: entry.note || '',
  }
}

export function firestoreStore(uid) {
  const col = collection(db, 'users', uid, 'entries')
  const ref = (id) => doc(col, id)

  return {
    subscribe(onData, onError) {
      return onSnapshot(
        col,
        (snap) => onData(sortEntries(snap.docs.map((d) => ({ id: d.id, ...clean(d.data()) })))),
        onError,
      )
    },
    async add(entry) {
      const id = newId()
      await setDoc(ref(id), { ...clean(entry), createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
      return id
    },
    async update(entry) {
      await setDoc(ref(entry.id), { ...clean(entry), updatedAt: serverTimestamp() }, { merge: true })
    },
    async remove(id) {
      await deleteDoc(ref(id))
    },
    /** Writes entries keeping their ids (used for undo and sample data). */
    async putMany(entries) {
      for (let i = 0; i < entries.length; i += 400) {
        const batch = writeBatch(db)
        for (const e of entries.slice(i, i + 400)) {
          batch.set(ref(e.id), { ...clean(e), createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
        }
        await batch.commit()
      }
    },
    async removeMany(ids) {
      for (let i = 0; i < ids.length; i += 400) {
        const batch = writeBatch(db)
        for (const id of ids.slice(i, i + 400)) batch.delete(ref(id))
        await batch.commit()
      }
    },
  }
}

export function localStore() {
  let entries = loadEntries()
  const listeners = new Set()
  const commit = (next) => {
    entries = sortEntries(next)
    saveEntries(entries)
    listeners.forEach((l) => l(entries))
  }
  return {
    subscribe(onData) {
      listeners.add(onData)
      onData(sortEntries(entries))
      return () => listeners.delete(onData)
    },
    async add(entry) {
      const id = newId()
      commit([...entries, { ...clean(entry), id }])
      return id
    },
    async update(entry) {
      commit(entries.map((e) => (e.id === entry.id ? { ...clean(entry), id: e.id } : e)))
    },
    async remove(id) {
      commit(entries.filter((e) => e.id !== id))
    },
    async putMany(list) {
      const ids = new Set(list.map((e) => e.id))
      commit([...entries.filter((e) => !ids.has(e.id)), ...list.map((e) => ({ ...clean(e), id: e.id }))])
    },
    async removeMany(ids) {
      const set = new Set(ids)
      commit(entries.filter((e) => !set.has(e.id)))
    },
  }
}
