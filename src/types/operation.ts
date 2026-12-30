// Tipos del módulo "Operación" (fase 2): espejo de CONTRATO-API.md.
import type { Booking, ID, PaymentConfirmation, PersonRef } from './api'

/** Línea del catálogo (con variante) o valor libre como en la Base. */
export type ProductionItemInput = { service: ID; variant?: string; quantity: number } | { name: string; unitPrice: number; quantity: number }

export interface PaymentAccountOption {
  label: string
  /** null = no entra dinero (canje, plan mensual). */
  method: 'cash' | 'transfer' | 'card' | null
}

export interface OperatorOption {
  _id: ID
  name: string
  color?: string
  position?: string
  branches: ID[]
}

export interface ProductionOptions {
  accounts: PaymentAccountOption[]
  branches: { _id: ID; name: string; zones: string[] }[]
  operators: OperatorOption[]
}

export interface ProductionInput {
  bookingId?: ID
  branch: ID
  date: string
  time?: string
  operators: ID[]
  customer: { _id?: ID; name?: string; phone?: string }
  zone: string
  items: ProductionItemInput[]
  discount?: number
  paymentAccount: string
  paymentConfirmation: PaymentConfirmation
  tip?: number
  notes?: string
  /** "Confirmado" en transferencia: comprobante subido. En efectivo: dinero recibido. */
  proofUrl?: string
  cashConfirmed?: boolean
}

export interface ProductionRow {
  _id: ID
  code: string
  date: string
  time: string
  branch: ID
  status: Booking['status']
  source?: Booking['source']
  customer: { _id: ID; name: string; phone?: string } | null
  operators: { _id: ID; name: string; color?: string }[]
  zone: string
  items: { name: string; variant?: string; quantity: number; subtotal: number }[]
  total: number
  tip: number
  paymentAccount: string
  paymentConfirmation: PaymentConfirmation
  paymentStatus: Booking['paymentStatus']
  balance: number
  notes: string
  novedades: number
}

export interface ProductionList {
  items: ProductionRow[]
  total: number
  page: number
  pages: number
  from: string
  to: string
  totals: {
    count: number
    production: number
    tip: number
    balance: number
    receivable: number
    /** Transferencias en revisión ("Por confirmar"). */
    toConfirm?: number
    byConfirmation: Partial<Record<PaymentConfirmation, { count: number; total: number; balance: number }>>
  }
}

export interface NovedadRow {
  _id: ID
  bookingId: ID
  code: string
  date: string
  branch: ID
  text: string
  photos?: string[]
  at: string
  by?: PersonRef
  customer?: string
  operator: { _id: ID; name: string; color?: string } | null
}

/** Cobro reportado por el operador al terminar (efectivo o transferencia). */
export interface OperatorCollection {
  _id: ID
  code: string
  date: string
  time: string
  branch: ID
  customer: { name: string; phone?: string } | null
  operators: { _id: ID; name: string; color?: string }[]
  total: number
  balance: number
  paymentAccount: string
  method: 'cash' | 'transfer'
  cashReceived: number
  reportedAt: string
  reportedBy: string
  /** A quién dijo el operador que entrega el efectivo. */
  handedTo: { id: string; name: string } | null
  receivedAt: string | null
  receivedBy: string
  receivedAmount: number
  proofUrl: string
}

export type StaffIncidentType = 'late' | 'absence' | 'fight' | 'customer_issue' | 'damage' | 'inconsistency' | 'complaint' | 'other'

/** Novedad del personal (no de un servicio): llegó tarde, pelea, problema con cliente… */
export interface StaffIncident {
  _id: ID
  /** null = novedad general (no es de una persona). */
  user: { _id: ID; name: string; color?: string } | null
  branch: ID | null
  type: StaffIncidentType
  date: string
  text: string
  by: PersonRef | null
  createdAt: string
}

export type ShiftStatus = 'active' | 'off' | 'half' | 'mechanic' | 'extra'

export interface ShiftMonth {
  month: string
  days: { date: string; weekday: number }[]
  operators: (OperatorOption & { active: boolean; freeDays: number[]; extraDayAmount: number | null })[]
  cells: Record<ID, Record<string, ShiftStatus>>
}

export type GoalStatus = 'no_goal' | 'meets' | 'misses' | 'in_progress'

export interface GoalRow {
  active: boolean
  assigned: boolean
  commissionPercent: number | null
  extraDayAmount: number | null
  operator: ID
  name: string
  color?: string
  position: string
  goal: number
  production: number
  compliance: number | null
  diff: number
  status: GoalStatus
  notes: string
}

export interface GoalMonth {
  month: string
  inProgress: boolean
  summary: {
    goalTotal: number
    production: number
    companyProduction: number
    compliance: number | null
    meeting: number
    notMeeting: number
    withoutGoal: number
  }
  items: GoalRow[]
}

export interface CommissionTier {
  /** Excedente en centavos a partir del cual (estrictamente mayor) aplica el %. */
  above: number
  percent: number
}

export interface CommissionRule {
  dailyBase: number
  tiers: CommissionTier[]
  supervisorPercent: number
  exceptions: { operator: ID; name?: string; tiers: CommissionTier[]; note: string }[]
  /** 1 = mes calendario; 16 = del 16 del mes anterior al 15. */
  periodStartDay?: 1 | 16
  /** "total" = lo cobrado (con descuento); "subtotal" = precio de lista. */
  productionBasis?: 'total' | 'subtotal'
  supervisorMode?: 'percent' | 'fixed'
  /** Monto fijo del supervisor por período (centavos). */
  supervisorFixed?: number
  /** Comisión por meta: % de cada dólar sobre la meta, por sucursal. */
  branchPercents?: BranchPercent[]
}

export interface BranchPercent {
  branch: ID
  name: string
  percent: number
}

/** Comisión por meta mensual de un operador (centavos). */
export interface GoalCommissionRow {
  commissionPercent: number | null
  extraDayAmount: number | null
  extraDays: number
  extraAmount: number
  operator: ID
  name: string
  color: string
  /** null = sin meta puesta ese mes. */
  goal: number | null
  production: number
  excess: number
  progress: number | null
  branches: { branch: ID; name: string; production: number; excess: number; percent: number; commission: number }[]
  commission: number
}

export interface GoalCommissionSheet {
  month: string
  from: string
  to: string
  percents: BranchPercent[]
  basis: 'total' | 'subtotal'
  items: GoalCommissionRow[]
  summary: { production: number; commission: number; withGoal: number; withoutGoal: number; overGoal: number }
}

export interface CommissionCell {
  production: number
  excess: number
  percent: number
  fee: number
  supervisorFee: number
}

interface QFee {
  fee: number
  supervisorFee: number
  adjustments: number
}

export interface CommissionSheet {
  month: string
  rule: CommissionRule
  operators: { _id: ID; name: string; color?: string; supervisor: ID | null; supervisorName: string }[]
  days: { date: string; cells: Record<ID, CommissionCell> }[]
  totals: { operator: ID; name: string; production: number; fee: number; supervisorFee: number; adjustments: number; total: number; q1: QFee; q2: QFee }[]
  supervisors: { supervisor: ID | null; name: string; q1: number; q2: number; total: number }[]
  adjustments: { _id: ID; date: string; operator: ID; name: string; kind: 'operator' | 'supervisor'; amount: number; note: string; createdBy?: PersonRef }[]
  summary: {
    production: number
    operators: number
    supervisor: number
    total: number
    q1: { operators: number; supervisor: number; total: number }
    q2: { operators: number; supervisor: number; total: number }
  }
}
