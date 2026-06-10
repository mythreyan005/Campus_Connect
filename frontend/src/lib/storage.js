export const storage = {
  get(key, fallback = null) {
    try {
      const value = window.localStorage.getItem(key)
      return value ? JSON.parse(value) : fallback
    } catch {
      return fallback
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch (e) {
      console.warn('LocalStorage write failed:', e)
    }
  },
  remove(key) {
    window.localStorage.removeItem(key)
  },
}
