import { apiRequest, invalidateCache, refreshSession, setAccessToken } from '../lib/api'

/** Operaciones de cuenta contra /api/auth del backend. */
export const authService = {
  async register({ username, password, displayName }) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: { username, password, displayName },
      auth: false,
    })
    setAccessToken(data.accessToken)
    invalidateCache()
    return data.user
  },

  async login({ username, password }) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { username, password },
      auth: false,
    })
    setAccessToken(data.accessToken)
    invalidateCache()
    return data.user
  },

  /** Recupera la sesión al abrir la app usando la cookie de refresco. Devuelve el usuario o null. */
  async restoreSession() {
    const data = await refreshSession()
    return data?.user ?? null
  },

  /** Cambia la contraseña. El servidor cierra las demás sesiones y da un token nuevo para esta. */
  async changePassword({ currentPassword, newPassword }) {
    const data = await apiRequest('/auth/password', {
      method: 'PUT',
      body: { currentPassword, newPassword },
    })
    setAccessToken(data.accessToken)
  },

  /** Cierra la sesión en los demás dispositivos. El servidor da un token nuevo para esta. */
  async logoutOthers(password) {
    const data = await apiRequest('/auth/logout-others', { method: 'POST', body: { password } })
    setAccessToken(data.accessToken)
  },

  /** Borra la cuenta y todos sus datos en el servidor. No se puede deshacer. */
  async deleteAccount(password) {
    await apiRequest('/auth/delete-account', { method: 'POST', body: { password } })
    setAccessToken(null)
    invalidateCache()
  },

  async logout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST', auth: false })
    } finally {
      setAccessToken(null)
      invalidateCache()
    }
  },
}
