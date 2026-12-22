import { create } from 'zustand'
import i18n from '../i18n'
import { ApiError, onSessionExpired } from '../lib/api'
import { authService } from '../services/authService'

function messageFrom(error, fallback) {
  if (error instanceof ApiError || error instanceof Error) return error.message || fallback
  return fallback
}

export const useAuthStore = create((set) => ({
  user: null,
  isAuthReady: false,
  isAuthLoading: false,
  authError: undefined,
  /** Aviso que no es un error, para la pantalla de acceso. */
  authNotice: undefined,

  restoreSession: async () => {
    try {
      const user = await authService.restoreSession()
      set({ user, isAuthReady: true })
    } catch (error) {
      // No se sabe si la sesión vale porque el servidor no responde: se dice, en vez de callarlo (AC-6.8).
      set({ user: null, isAuthReady: true, authError: messageFrom(error, i18n.t('errors.cannotConnect')) })
    }
  },

  login: async (credentials) => {
    set({ isAuthLoading: true, authError: undefined, authNotice: undefined })
    try {
      const user = await authService.login(credentials)
      set({ user, isAuthLoading: false })
      return true
    } catch (error) {
      set({ isAuthLoading: false, authError: messageFrom(error, i18n.t('errors.loginFailed')) })
      return false
    }
  },

  register: async (data) => {
    set({ isAuthLoading: true, authError: undefined, authNotice: undefined })
    try {
      const user = await authService.register(data)
      set({ user, isAuthLoading: false })
      return true
    } catch (error) {
      set({ isAuthLoading: false, authError: messageFrom(error, i18n.t('errors.registerFailed')) })
      return false
    }
  },

  logout: async () => {
    set({ isAuthLoading: true })
    try {
      await authService.logout()
    } finally {
      set({ user: null, isAuthLoading: false, authError: undefined })
    }
  },

  /** Los fallos se lanzan: el formulario que lo pide los enseña junto al campo. */
  changePassword: (passwords) => authService.changePassword(passwords),

  logoutOthers: (password) => authService.logoutOthers(password),

  deleteAccount: async (password) => {
    await authService.deleteAccount(password)
    set({ user: null, authError: undefined, authNotice: i18n.t('account.deleted') })
  },

  clearAuthError: () => set({ authError: undefined, authNotice: undefined }),
}))

onSessionExpired(() => {
  useAuthStore.setState({ user: null, authError: i18n.t('errors.SESSION_EXPIRED') })
})
