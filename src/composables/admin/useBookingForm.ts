import { computed, reactive, ref, watch } from 'vue'
import { serviceArea } from '@/utils/serviceArea'
import { useRouter } from 'vue-router'
import { bookingsService } from '@/services/bookings.service'
import { managementService } from '@/services/management.service'
import { publicService } from '@/services/public.service'
import { useAdminScope } from '@/stores/adminScope'
import { useToastStore } from '@/stores/toast'
import { cartItems, localSubtotal, type Cart } from '@/composables/booking/cart'
import { errorMessage, toCents, todayISO } from '@/utils/format'
import type { BookingLocation, BookingStatus, Customer, PaymentMethod, QuoteResult, Service } from '@/types/api'

/** Estado y envío del formulario "Nuevo pedido" del panel. */
export function useBookingForm() {
  const scope = useAdminScope()
  const toast = useToastStore()
  const router = useRouter()

  const services = ref<Service[]>([])
  const cart = ref<Cart>({})
  const quote = ref<QuoteResult | null>(null)
  const busy = ref(false)
  const uploading = ref(false)

  const form = reactive({
    branch: scope.branch || '',
    date: todayISO(1),
    time: '08:00',
    customer: { name: '', email: '', phone: '', documentId: '' },
    address: '',
    reference: '',
    // Punto en el mapa, GPS o enlace de Google Maps que mandó el cliente (opcional).
    location: null as BookingLocation | null,
    notes: '',
    paymentMethod: 'cash' as PaymentMethod,
    transferProofUrl: '',
    discount: '',
    operators: [] as string[],
    status: 'confirmed' as BookingStatus,
    invoice: { required: false, name: '', documentId: '', email: '', phone: '', address: '' },
  })

  managementService
    .services()
    .then((list) => (services.value = list.filter((s) => s.active !== false).sort((a, b) => a.order - b.order)))
    .catch((e) => toast.error(errorMessage(e)))

  // Totales: subtotal local al instante y confirmación del servidor con debounce.
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(
    cart,
    (c) => {
      clearTimeout(timer)
      const items = cartItems(c)
      if (!items.length) return (quote.value = null)
      timer = setTimeout(async () => {
        try {
          quote.value = await publicService.quote(items)
        } catch {
          quote.value = null
        }
      }, 350)
    },
    { deep: true },
  )

  /** Cliente ya registrado elegido en el buscador: no se vuelve a escribir nada. */
  const picked = ref<Customer | null>(null)
  watch(
    () => [scope.visibleBranches, scope.operators, form.operators, picked.value] as const,
    ([areas, operators, ids, customer]) => {
      const assigned = operators.filter(o => ids.includes(o._id)).flatMap(o => o.branches)
      form.branch = serviceArea(areas.filter(a => a.active), '', customer?.branch, assigned)
    },
    { immediate: true },
  )
  function pickCustomer(c: Customer | null) {
    picked.value = c
    if (!c) {
      Object.assign(form.customer, { name: '', email: '', phone: '', documentId: '' })
      Object.assign(form, { address: '', reference: '', location: null })
      return
    }
    Object.assign(form.customer, { name: c.name || '', email: c.email || '', phone: c.phone || '', documentId: c.documentId || '' })
    form.address = c.address || ''
    form.reference = c.reference || ''
    form.location = c.location && (c.location.lat != null || c.location.url) ? { ...c.location } : null
  }

  const subtotal = computed(() => quote.value?.subtotal ?? localSubtotal(cart.value, services.value))
  const discountCents = computed(() => Math.max(0, toCents(form.discount || 0)))
  const total = computed(() => Math.max(0, subtotal.value - discountCents.value))

  async function uploadProof(file: File) {
    uploading.value = true
    try {
      form.transferProofUrl = (await managementService.uploadFile(file)).url
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      uploading.value = false
    }
  }

  function validate(): string {
    if (!form.branch) return 'No hay cobertura disponible para este pedido'
    if (!cartItems(cart.value).length) return 'Agrega al menos un servicio'
    if (!form.date || !form.time) return 'Indica fecha y hora'
    if (!form.customer.name.trim() || !form.customer.phone.trim()) return 'Nombre y teléfono del cliente son obligatorios'
    if (!form.address.trim()) return 'Indica la dirección del servicio'
    return ''
  }

  async function submit() {
    const err = validate()
    if (err) return toast.error(err)
    busy.value = true
    try {
      const booking = await bookingsService.create({
        branch: form.branch,
        items: cartItems(cart.value),
        date: form.date,
        time: form.time,
        customer: picked.value ? { _id: picked.value._id, ...form.customer } : { ...form.customer },
        address: form.address,
        reference: form.reference,
        location: form.location || undefined,
        notes: form.notes,
        paymentMethod: form.paymentMethod,
        transferProofUrl: form.transferProofUrl || undefined,
        invoice: form.invoice.required ? { ...form.invoice } : undefined,
        operators: form.operators,
        discount: discountCents.value || undefined,
        status: form.status,
      })
      toast.success(`Servicio ${booking.code} agendado`)
      router.replace(`/admin/pedidos/${booking._id}`)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      busy.value = false
    }
  }

  return { form, cart, services, quote, picked, pickCustomer, subtotal, discountCents, total, busy, uploading, uploadProof, submit }
}
