// Tipos del contrato (CONTRATO-API.md). Dinero siempre en centavos enteros.

export type ID = string

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pages: number
}

export interface ApiError {
  status: number
  message: string
  data?: unknown
}

// ---------- Catálogo ----------
export interface Branch {
  _id: ID
  name: string
  slug: 'samborondon' | 'via-a-la-costa' | string
  address: string
  phone: string
  whatsapp: string
  email: string
  active: boolean
  openingTime: string
  closingTime: string
  slotMinutes: number
  /** Horas fijas de los turnos ("08:00", "09:30"…); si hay, mandan sobre apertura–cierre. */
  slotTimes?: string[]
  workDays: number[]
  /** Urbanizaciones / zonas que atiende (fase 2). */
  zones?: string[]
}

export type Role = 'admin' | 'manager' | 'operator' | 'supervisor' | 'assistant' | 'dispatcher'

export interface User {
  _id: ID
  name: string
  email: string
  phone?: string
  role: Role
  branches: ID[]
  active: boolean
  color?: string
  createdAt?: string
  /** Fase 2: cargo, sueldo (centavos), si gana FEE y quién cobra su FEE supervisor. */
  position?: '' | 'supervisor' | 'base_assistant' | 'washer'
  monthlySalary?: number
  commissions?: boolean
  supervisor?: ID | null
  hasPanelAccess?: boolean
  /** Tiene contraseña para entrar (si no, entra con código al correo). */
  hasPassword?: boolean
}

/** "autos" = línea NEMO CAR; el resto = NEMO HOME & OFFICE. */
export type ServiceCategory =
  | 'autos'
  | 'alfombras'
  | 'muebles'
  | 'colchones'
  | 'especializados'
  | 'oficinas'
  | 'infantiles'
export type ServiceUnit = 'unidad' | 'm2' | 'servicio'

/** Opción de precio: tamaño de vehículo, medida, plan por m²… `priceMax` > 0 = rango (se cobra `price`). */
export interface ServiceVariant {
  label: string
  price: number
  priceMax: number
  durationMinutes: number
}

/** Tramo por cantidad: el precio del tramo alcanzado aplica a todas las unidades. */
export interface PriceTier {
  minQty: number
  unitPrice: number
}

export interface Service {
  _id: ID
  name: string
  slug: string
  category: ServiceCategory
  description: string
  imageUrl?: string
  /** Precio base; con variantes o tramos es el menor ("desde"). */
  price: number
  priceMax: number
  unit: ServiceUnit
  /** Solo agenda interna: no mostrar en la web. */
  durationMinutes: number
  durationLabel: string
  deliveryNote: string
  priceNote: string
  features: string[]
  variants: ServiceVariant[]
  priceTiers: PriceTier[]
  minQty: number
  /** Opción incluida sin costo que elige el cliente (Detailing Interior: techo o asientos). */
  choices?: string[]
  /** Pregunta de la opción: "Incluye limpieza de". */
  choiceLabel?: string
  isExtra: boolean
  active: boolean
  order: number
}

export interface Customer {
  _id: ID
  name: string
  email: string
  phone: string
  documentId?: string
  address?: string
  /** Saldo a favor (centavos) por excedentes de pagos anteriores. */
  credit?: number
  /** Última referencia y ubicación usadas: se precargan en el próximo servicio. */
  reference?: string
  location?: BookingLocation | null
  notes?: string
  branch?: ID
  totalOrders: number
  totalSpent: number
  createdAt: string
}

/** Ficha del cliente con sesión ("Mi cuenta"). */
export interface CustomerAccount {
  _id: ID
  name: string
  email: string
  phone: string
  documentId: string
  address: string
  createdAt?: string
}

export type CustomerProfileInput = Partial<Pick<CustomerAccount, 'name' | 'phone' | 'documentId' | 'address'>>

// ---------- Pedidos ----------
export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'on_the_way'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'

/** 'whatsapp' = pago por coordinar por WhatsApp (solo en el pedido; un Payment siempre es card/cash/transfer). */
export type PaymentMethod = 'card' | 'cash' | 'transfer' | 'whatsapp'
/** 'whatsapp' = terminó en el chat (web con "Coordinar por WhatsApp" o pedido rápido del panel). */
export type BookingSource = 'web' | 'admin' | 'import' | 'whatsapp'
export type PaymentStatus = 'pending' | 'review' | 'partial' | 'paid' | 'refunded'

export interface BookingItem {
  service: ID | null
  name: string
  variant?: string
  /** Opción incluida elegida (techo o asientos); '' si el servicio no la pide. */
  choice?: string
  unitPrice: number
  /** Tope del rango (solo informativo); 0 = precio fijo. */
  unitPriceMax?: number
  unit?: ServiceUnit
  quantity: number
  subtotal: number
  isExtra?: boolean
}

export interface InvoiceData {
  required: boolean
  name: string
  documentId: string
  email: string
  /** Teléfono de contacto para la factura (obligatorio en la web). */
  phone: string
  address: string
}

/** Ubicación GPS del servicio: coordenadas del celular y/o enlace de Google Maps. */
export interface BookingLocation {
  lat: number | null
  lng: number | null
  /** Precisión del GPS en metros (0 = desconocida / enlace pegado). */
  accuracy: number
  url: string
}

export interface HistoryEntry {
  at: string
  by?: string | { id?: string; name?: string }
  action: string
  note?: string
}

export interface OperatorRef {
  _id: ID
  name: string
  color?: string
}

export interface CustomerRef {
  _id: ID
  name: string
  email: string
  phone: string
}

export interface Booking {
  _id: ID
  code: string
  branch: ID | Branch
  customer: CustomerRef
  /** 'import' = fila del Excel histórico (código HIS-…); 'whatsapp' = terminó en el chat. */
  source: BookingSource
  items: BookingItem[]
  subtotal: number
  discount: number
  total: number
  date: string
  time: string
  durationMinutes: number
  address: string
  reference?: string
  notes?: string
  status: BookingStatus
  operators: OperatorRef[]
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  amountPaid: number
  balance: number
  transferProofUrl?: string
  invoice?: InvoiceData
  location?: BookingLocation | null
  history?: HistoryEntry[]
  createdAt: string
  updatedAt: string
  /** Fase 2 (Base del Excel): urbanización, propina, cuenta del pago, confirmación y novedades. */
  zone?: string
  tip?: number
  paymentAccount?: string
  paymentConfirmation?: PaymentConfirmation
  novedades?: Novedad[]
  /** Ubicación que marcó el operador al iniciar el servicio. */
  startCheck?: { lat: number; lng: number; accuracy: number; at: string; by?: PersonRef } | null
  /** Cierre del operador: cómo pagó el cliente y cuánto efectivo recibió (centavos). */
  closeReport?: {
    method: 'cash' | 'transfer'
    cashReceived: number
    at: string
    by?: PersonRef
    handedTo?: PersonRef | null
    receivedAt?: string | null
    receivedBy?: PersonRef | null
    receivedAmount?: number
    proofUrl?: string
  } | null
}

/** Servicio como lo ve el operador: sin montos ni pagos. */
export interface OperatorJob {
  _id: ID
  code: string
  date: string
  time: string
  durationMinutes: number
  status: BookingStatus
  customer: { name: string; phone: string } | null
  branch: { name: string; address: string; phone: string } | null
  address: string
  reference: string
  zone: string
  location: BookingLocation | null
  notes: string
  items: { name: string; variant: string; choice: string; unit?: string; quantity: number }[]
  operators: OperatorRef[]
  startCheck: { at: string; accuracy: number } | null
  closeReport: { method: 'cash' | 'transfer'; cashReceived: number; at: string; handedTo?: string; received?: boolean } | null
  novedades: { _id: ID; text: string; photos: string[]; by: string; at: string }[]
}

export interface OperatorDay {
  date: string
  shift: { status: 'active' | 'off' | 'half' | 'mechanic' | 'extra'; halfDayUntil: string }
  bookings: OperatorJob[]
}

export type PaymentConfirmation = 'pending_confirmation' | 'confirmed' | 'pending_payment' | 'lost' | 'exchange'

export interface Novedad {
  _id: ID
  text: string
  photos?: string[]
  operator: ID | null
  by?: PersonRef
  at: string
}

/** Pedido en "Mis pedidos": resumen + token para abrir el seguimiento. */
export interface CustomerBooking {
  _id: ID
  code: string
  branch: ID
  branchName: string
  items: { name: string; variant?: string; unit?: ServiceUnit; quantity: number }[]
  total: number
  amountPaid: number
  balance: number
  date: string
  time: string
  status: BookingStatus
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  accessToken: string
  trackingUrl: string
  createdAt: string
}

export interface PersonRef {
  id: ID
  name: string
}

export type PaymentRecordStatus = 'pending' | 'review' | 'approved' | 'rejected' | 'refunded'

export interface Payment {
  _id: ID
  booking: ID
  bookingCode: string
  branch: ID
  amount: number
  method: PaymentMethod
  provider: 'payphone' | 'manual'
  status: PaymentRecordStatus
  proofUrl?: string
  reference?: string
  /** Cuenta donde entró el dinero ("Transferencia Pichincha"…), fase 2. */
  account?: string
  clientTransactionId?: string
  transactionId?: string
  note?: string
  registeredBy?: PersonRef
  reviewedBy?: PersonRef
  reviewedAt?: string
  /** Fecha en que entró el dinero (o la del servicio en el historial). */
  paidAt?: string
  customer?: { name?: string; phone?: string } | null
  createdAt: string
}

export interface BookingDetail extends Booking {
  payments?: Payment[]
}

// ---------- Gastos ----------
export type ExpenseCategory =
  | 'insumos'
  | 'sueldos'
  | 'transporte'
  | 'servicios_basicos'
  | 'arriendo'
  | 'mantenimiento'
  | 'marketing'
  | 'impuestos'
  | 'otros'
  // Fase 2: categorías reales del Excel de gerencia.
  | 'combustible'
  | 'quimicos'
  | 'anticipos'
  | 'usuarios_adicionales'
  | 'importaciones'
  | 'productos_importados'
  | 'recargas'
  | 'propinas'
  | 'internet'
  | 'luz'
  | 'agua'
  | 'gastos_mecanicos'
  | 'rodapies'
  | 'reparaciones'
  | 'uniformes'
  | 'imprevistos'
  | 'comisiones'

export type PaidFrom = 'petty_cash' | 'management'
export type ExpenseKind = 'variable' | 'fixed'

export interface Expense {
  _id: ID
  branch: ID | null
  date: string
  category: ExpenseCategory
  description: string
  amount: number
  paymentMethod: PaymentMethod
  paidFrom: PaidFrom
  supplier?: string
  receiptUrl?: string
  createdBy?: PersonRef
  createdAt: string
  /** Fase 2: fijo / variable, recurrente, diferido en cuotas y colaborador (anticipos). */
  kind?: ExpenseKind
  recurring?: boolean
  seriesKey?: string
  installment?: { number: number; count: number; totalAmount: number } | null
  employee?: ID | null
  /** Gasto creado al marcar pagado un "Pago por realizar" (se cambia desde allí). */
  payable?: ID | null
}

// ---------- Oficinas ----------
/** Básico / Profundo por m²; mensual = tarifa especial (sin estimado). */
export type OfficePlan = 'basico' | 'profundo' | 'mensual'
export type OfficeQuoteStatus = 'new' | 'contacted' | 'won' | 'lost'

export interface OfficeContact {
  name: string
  email: string
  phone: string
  company?: string
}

export interface BreakdownLine {
  label: string
  amount: number
}

export interface OfficeQuote {
  _id: ID
  code: string
  branch: ID
  contact: OfficeContact
  squareMeters: number
  plan: OfficePlan
  chairsFabric: number
  chairsMixed: number
  windows: number
  bathrooms: number
  notes?: string
  /** null = plan mensual: el equipo cotiza y contacta. */
  estimate: number | null
  breakdown: BreakdownLine[]
  status: OfficeQuoteStatus
  booking?: ID | null
  createdAt: string
}

// ---------- Configuración ----------
export interface BankAccount {
  bank: string
  type: string
  number: string
  holder: string
  documentId: string
}

export interface OfficePricing {
  basicPerM2: number
  deepPerM2: number
  chairFabric: number
  chairMixed: number
  windowTiers: PriceTier[]
  bathroomTiers: PriceTier[]
}

export interface Settings {
  businessName: string
  notifyEmails: string[]
  bankAccounts: BankAccount[]
  officePricing: OfficePricing
  bookingLeadHours: number
}

export interface PublicSettings {
  businessName: string
  bankAccounts: BankAccount[]
  officePricing: OfficePricing
  bookingLeadHours: number
  payphoneEnabled: boolean
}

// ---------- Público ----------
export interface Slot {
  time: string
  available: boolean
}

export interface Availability {
  date: string
  slots: Slot[]
}

export interface QuoteItemInput {
  service: ID
  variant?: string
  choice?: string
  quantity: number
}

export interface QuoteResult {
  items: BookingItem[]
  subtotal: number
  total: number
  durationMinutes: number
}

export interface PayphoneInit {
  token: string
  storeId: string
  clientTransactionId: string
  amount: number
  amountWithoutTax: number
  amountWithTax: number
  tax: number
  currency: string
  reference: string
  email?: string
  phoneNumber?: string
  documentId?: string
}

export interface BookingCustomerInput {
  /** Panel: cliente ya registrado elegido en el buscador. */
  _id?: ID
  name: string
  email: string
  phone: string
  documentId?: string
}

export interface CreateBookingInput {
  branch: ID
  items: QuoteItemInput[]
  date: string
  time: string
  customer: BookingCustomerInput
  address: string
  reference?: string
  notes?: string
  paymentMethod: PaymentMethod
  transferProofUrl?: string
  invoice?: InvoiceData
  /** Urbanización elegida (lista de la sucursal o "Otra"). */
  zone?: string
  location?: BookingLocation
}

export interface AdminCreateBookingInput extends CreateBookingInput {
  operators?: ID[]
  discount?: number
  status?: BookingStatus
}

export interface CreateBookingResult {
  booking: Booking
  accessToken: string
  payment?: PayphoneInit
}

export interface PayphoneConfirmResult {
  status: 'approved' | 'rejected'
  booking: Booking & { accessToken?: string }
  accessToken?: string
}

export interface OfficeQuoteInput {
  branch: ID
  contact: OfficeContact
  squareMeters: number
  plan: OfficePlan
  chairsFabric: number
  chairsMixed: number
  windows: number
  bathrooms: number
  notes?: string
}

// ---------- Admin: reportes ----------
export interface Dashboard {
  today: { bookings: number; completed: number; pending: number; income: number }
  period: { bookings: number; income: number; expenses: number; net: number; averageTicket: number }
  pendingTransfers: number
  /** Monto de transferencias en revisión ("Por confirmar"); no es deuda. */
  toConfirm?: number
  /** Por cobrar (centavos): sin plan mensual, canje, cortesía, perdidas ni transferencias en revisión. */
  receivables: number
  newOfficeQuotes: number
  /** Pedidos por WhatsApp sin confirmar. */
  whatsappPending?: number
  production?: {
    fortnight: 1 | 2
    fortnightFrom: string
    today: { amount: number; bookings: number }
    fortnightToDate: { amount: number; bookings: number }
    monthToDate: { amount: number; bookings: number }
    monthScheduled: { amount: number; bookings: number }
  }
  incomeByDay: { date: string; amount: number }[]
  topServices: { name: string; quantity: number; amount: number }[]
  byOperator: { name: string; bookings: number; amount: number }[]
  upcoming: Booking[]
}

export interface Agenda {
  date: string
  operators: User[]
  bookings: Booking[]
}

export interface IncomeStatement {
  month: string
  income: {
    total: number
    byMethod: Partial<Record<PaymentMethod, number>>
    byService: { name: string; quantity?: number; amount: number }[]
  }
  expenses: {
    total: number
    byCategory: { category: ExpenseCategory; amount: number }[]
    pettyCash: number
    management: number
  }
  net: number
}

export interface ProductionReport {
  byService: { service: ID; name: string; quantity: number; amount: number }[]
  byOperator: { operator: ID; name: string; bookings: number; amount: number }[]
  byDay: { date: string; bookings: number; amount: number }[]
}

export interface CashReport {
  date: string
  income: { total: number; byMethod: Partial<Record<PaymentMethod, number>> }
  pettyCashExpenses: { total: number; items: Expense[] }
  balance: number
}

export interface CustomerDetail extends Customer {
  bookings: Booking[]
}
