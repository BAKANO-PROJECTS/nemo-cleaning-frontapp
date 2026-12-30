import { defineStore } from 'pinia'
import { managementService } from '@/services/management.service'
import { useUserStore } from './user'
import type { Branch, User } from '@/types/api'

/** Gerencia ve la operación completa. El API acota al resto según sus permisos. */
export const useAdminScope = defineStore('adminScope', {
  state: () => ({
    branches: [] as Branch[],
    operators: [] as User[],
    loaded: false,
  }),

  getters: {
    visibleBranches(s): Branch[] {
      const user = useUserStore().user
      if (!user || user.role === 'admin') return s.branches
      return s.branches.filter((b) => user.branches.includes(b._id))
    },
    branch(): string {
      const user = useUserStore().user
      return user && user.role !== 'admin' && user.branches.length === 1 ? user.branches[0] || '' : ''
    },
    canSeeAll(): boolean {
      return useUserStore().isAdmin
    },
    branchName: (s) => (id?: string | null) => s.branches.find((b) => b._id === id)?.name || '',
    query(): string | undefined {
      return this.branch || undefined
    },
  },

  actions: {
    async load(force = false) {
      if (this.loaded && !force) return
      try {
        const [branches, operators] = await Promise.all([
          managementService.branches(),
          useUserStore().role === 'dispatcher' ? [] : managementService.users('operator').catch(() => [] as User[]),
        ])
        this.branches = branches
        this.operators = operators
        this.loaded = true
      } catch {
        /* el panel sigue funcionando sin selector */
      }
    },

    reset() {
      this.loaded = false
      this.branches = []
      this.operators = []
    },
  },
})
