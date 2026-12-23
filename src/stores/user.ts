import { defineStore } from 'pinia'
import { authService } from '@/services/auth.service'
import { TOKEN_KEY, readToken } from '@/services/httpBase'
import type { Role, User } from '@/types/api'

export const useUserStore = defineStore('user', {
  state: () => ({
    user: null as User | null,
    loading: false,
  }),

  getters: {
    isAuthenticated: (s) => Boolean(s.user),
    role: (s): Role | null => s.user?.role ?? null,
    isAdmin: (s) => s.user?.role === 'admin',
    canManageCosts: (s) => s.user?.role === 'admin' || s.user?.role === 'assistant',
    isManager: (s) => s.user?.role === 'manager',
    isOperator: (s) => s.user?.role === 'operator',
    /** Ruta de inicio según el rol: el operador solo ve sus servicios. */
    home: (s) => {
      switch (s.user?.role) {
        case 'operator': return '/admin/mis-servicios'
        case 'supervisor': return '/admin/agenda'
        case 'assistant': return '/admin/gastos'
        case 'dispatcher': return '/admin/insumos'
        default: return '/admin'
      }
    },
  },

  actions: {
    hasRole(roles?: Role[]) {
      if (!roles || roles.length === 0) return true
      return Boolean(this.user && roles.includes(this.user.role))
    },

    /** Acceso con correo y contraseña. */
    async loginWithPassword(email: string, password: string) {
      return this.saveSession(await authService.login(email, password))
    },

    /** Recuperar contraseña: la cambia y deja la sesión abierta. */
    async resetPassword(email: string, code: string, password: string) {
      return this.saveSession(await authService.resetPassword(email, code, password))
    },

    /** Segundo paso del acceso por código: guarda el token y la cuenta. */
    async verifyCode(email: string, code: string) {
      return this.saveSession(await authService.verify(email, code))
    },

    saveSession({ token, user }: { token: string; user: User }) {
      try {
        localStorage.setItem(TOKEN_KEY, token)
      } catch {
        /* modo privado: la sesión dura lo que la pestaña */
      }
      this.user = user
      return user
    },

    /** Recupera la sesión guardada verificándola contra /auth/me. */
    async restore() {
      if (this.user) return this.user
      if (!readToken()) return null
      this.loading = true
      try {
        this.user = await authService.me()
        return this.user
      } catch (e) {
        // Solo un 401 invalida la sesión; si el servidor está caído se conserva el token.
        if ((e as { status?: number }).status === 401) this.clear()
        return null
      } finally {
        this.loading = false
      }
    },

    clear() {
      this.user = null
      try {
        localStorage.removeItem(TOKEN_KEY)
      } catch {
        /* nada */
      }
    },
  },
})
