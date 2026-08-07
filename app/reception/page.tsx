'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// ==========================================
// INTERFACES Y TIPADO DE DATOS (TypeScript)
// ==========================================
interface UserData {
  id?: string
  full_name: string
  role: 'superadmin' | 'admin' | 'receptionist' | 'waiter' | 'chef' | 'housekeeping' | 'guide' | 'events_coordinator' | 'inventory_manager'
  tenant_id: string
}

interface RoomRate {
  season_name: string
  price_per_night: number
}

interface RoomAmenity {
  inventory_item_id?: string
  item: string
  qty: number
}

interface InventoryItem {
  id: string
  name: string
  category: string
  unit: string
  average_cost: number
  min_stock_alert: number
}

interface WarehouseStock {
  inventory_item_id: string
  quantity: number
}

interface Room {
  id: string
  room_number: string
  room_type: string
  status: 'available' | 'occupied' | 'cleaning' | 'maintenance'
  amenities?: RoomAmenity[]
  is_event_saloon?: boolean
  capacity?: number
  description?: string
  check_in_time?: string
  check_out_time?: string
  base_price?: number
  discount_percentage?: number
  seasonal_offer_name?: string
  seasonal_offer_type?: 'fixed' | 'percentage'
  seasonal_offer_value?: number
  seasonal_offer_price?: number
  room_rates?: RoomRate | RoomRate[] | null
}

interface Guest {
  id: string
  full_name: string
  document_id?: string
  phone: string
  email: string
}

interface Booking {
  id: string
  guest_id: string
  room_id: string
  check_in: string
  check_out: string
  status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled'
  total_amount: number
  room_pin?: string | null
  is_pin_configured?: boolean
  guests: Guest | null
  rooms: { id: string; room_number: string; room_type: string; status: string } | null
}

interface GuestOrder {
  id: string
  order_type: string
  status: string
  total_amount: number
  created_at: string
}

interface GuestActivity {
  id: string
  reservation_date: string
  status: string
  activities: { title: string; price?: number } | null
}

interface Coupon {
  id?: string
  code: string
  type: 'percentage' | 'fixed'
  value: number
  scope: 'alojamiento' | 'restaurante' | 'actividades' | 'general'
  description?: string
}

export default function ReceptionDashboard() {
  const [user, setUser] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [darkMode, setDarkMode] = useState(true)
  const [activeTab, setActiveTab] = useState<'rooms' | 'bookings' | 'guests' | 'admin-rooms'>('rooms')
  
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  const [rooms, setRooms] = useState<Room[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [guests, setGuests] = useState<Guest[]>([])
  const [inventoryCatalog, setInventoryCatalog] = useState<InventoryItem[]>([])
  const [warehouseStocks, setWarehouseStocks] = useState<WarehouseStock[]>([])

  // Sincronización de Tracking & Desglose
  const [trackedBooking, setTrackedBooking] = useState<Booking | null>(null)
  const [guestOrders, setGuestOrders] = useState<GuestOrder[]>([])
  const [guestActivities, setGuestActivities] = useState<GuestActivity[]>([])
  const [loadingTracking, setLoadingTracking] = useState(false)
  const [checkoutConfirmOpen, setCheckoutConfirmOpen] = useState(false)
  const [showItemizedBreakdown, setShowItemizedBreakdown] = useState(false)

  // Asignación Express
  const [quickModalRoom, setQuickModalRoom] = useState<Room | null>(null)
  const [assignMode, setAssignMode] = useState<'existing' | 'new'>('existing')
  const [selectedExistingGuestId, setSelectedExistingGuestId] = useState('')
  const [qGuestName, setQGuestName] = useState('')
  const [qGuestPhone, setQGuestPhone] = useState('')
  const [qGuestEmail, setQGuestEmail] = useState('')
  const [qGuestDoc, setQGuestDoc] = useState('')
  const [nightsCount, setNightsCount] = useState<number>(1)
  const [applySeasonalRate, setApplySeasonalRate] = useState(true)

  // Modales generales
  const [newBookingModalOpen, setNewBookingModalOpen] = useState(false)
  const [newGuestModalOpen, setNewGuestModalOpen] = useState(false)
  const [newGuestForm, setNewGuestForm] = useState({ full_name: '', phone: '', email: '', document_id: '' })
  const [newBookingForm, setNewBookingForm] = useState({ guest_id: '', room_id: '', check_in: '', nights: 1 })

  // Extras desde Inventario Real o Entrada Libre
  const [extraChargeType, setExtraChargeType] = useState<'free' | 'inventory'>('free')
  const [extraAmenityName, setExtraAmenityName] = useState('')
  const [extraAmenityPrice, setExtraAmenityPrice] = useState<number>(50)
  const [extraInventoryItemId, setExtraInventoryItemId] = useState('')
  const [extraInventoryQty, setExtraInventoryQty] = useState<number>(1)
  const [extraInventoryCategoryFilter, setExtraInventoryCategoryFilter] = useState('all')

  // Cupones dinámicos
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null)

  // Administración de Unidades
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null)
  const [successModalOpen, setSuccessModalOpen] = useState(false)
  const [roomForm, setRoomForm] = useState({
    room_number: '',
    room_type: 'Standard',
    is_event_saloon: false,
    capacity: 2,
    description: '',
    check_in_time: '15:00',
    check_out_time: '11:00',
    base_price: 150,
    discount_percentage: 0,
    seasonal_offer_name: '',
    seasonal_offer_type: 'percentage' as 'fixed' | 'percentage',
    seasonal_offer_value: 15,
    amenities: [
      { inventory_item_id: '', item: 'Toallas de baño', qty: 2 },
      { inventory_item_id: '', item: 'Jabón corporal', qty: 2 }
    ] as RoomAmenity[]
  })

  // Filtros de búsqueda
  const [searchQuery, setSearchQuery] = useState('')
  const [bookingFilterStatus, setBookingFilterStatus] = useState<string>('all')
  const [sortByRecurrence, setSortByRecurrence] = useState(true)

  const router = useRouter()

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  const fetchFrontDeskData = useCallback(async (tenantId: string) => {
    try {
      const { data: roomsData } = await supabase
        .from('rooms')
        .select('*, room_rates(season_name, price_per_night)')
        .eq('tenant_id', tenantId)
        .order('room_number', { ascending: true })
      setRooms((roomsData as Room[]) || [])

      const { data: bookingsData } = await supabase
        .from('bookings')
        .select(`
          id, guest_id, room_id, check_in, check_out, status, total_amount, room_pin, is_pin_configured,
          guests (id, full_name, document_id, phone, email),
          rooms (id, room_number, room_type, status)
        `)
        .eq('tenant_id', tenantId)
        .order('check_in', { ascending: false })
      setBookings((bookingsData as unknown as Booking[]) || [])

      const { data: guestsData } = await supabase
        .from('guests')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('full_name', { ascending: true })
      setGuests((guestsData as Guest[]) || [])

      const { data: invData } = await supabase
        .from('inventory_items')
        .select('id, name, category, unit, average_cost, min_stock_alert')
        .eq('tenant_id', tenantId)
      setInventoryCatalog((invData as InventoryItem[]) || [])

      const { data: stockData } = await supabase
        .from('warehouse_stocks')
        .select('inventory_item_id, quantity')
        .eq('tenant_id', tenantId)
      setWarehouseStocks((stockData as WarehouseStock[]) || [])

    } catch (err) {
      console.error('Error al sincronizar datos:', err)
      showToast('Error al sincronizar registros con Supabase.', 'error')
    }
  }, [])

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return; }

      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single()

      if (!userData) { router.push('/login'); return; }

      setUser(userData as UserData)
      await fetchFrontDeskData(userData.tenant_id)
      setLoading(false)
    }
    init()
  }, [router, fetchFrontDeskData])

  const guestRecurrenceMap = useMemo(() => {
    const map: Record<string, number> = {}
    bookings.forEach(b => {
      if (b.guest_id) {
        map[b.guest_id] = (map[b.guest_id] || 0) + 1
      }
    })
    return map
  }, [bookings])

  // Cálculo financiero analítico por Huésped para el Directorio VIP
  const guestFinancialSummary = useMemo(() => {
    const summary: Record<string, { totalSpent: number; lodging: number; restaurant: number; activities: number; extras: number }> = {}
    
    bookings.forEach(b => {
      if (!b.guest_id) return
      if (!summary[b.guest_id]) {
        summary[b.guest_id] = { totalSpent: 0, lodging: 0, restaurant: 0, activities: 0, extras: 0 }
      }
      if (b.status !== 'cancelled') {
        summary[b.guest_id].lodging += Number(b.total_amount || 0)
        summary[b.guest_id].totalSpent += Number(b.total_amount || 0)
      }
    })
    return summary
  }, [bookings])

  const itemStockMap = useMemo(() => {
    const map: Record<string, number> = {}
    warehouseStocks.forEach(st => {
      map[st.inventory_item_id] = (map[st.inventory_item_id] || 0) + Number(st.quantity)
    })
    return map
  }, [warehouseStocks])

  const loadGuestTracking = async (booking: Booking) => {
    setTrackedBooking(booking)
    setLoadingTracking(true)
    setCheckoutConfirmOpen(false)
    setShowItemizedBreakdown(false)
    try {
      const { data: orders } = await supabase
        .from('orders')
        .select('id, order_type, status, total_amount, created_at')
        .eq('booking_id', booking.id)
      setGuestOrders((orders as GuestOrder[]) || [])

      const { data: acts } = await supabase
        .from('activity_reservations')
        .select('id, reservation_date, status, activities(title, price)')
        .eq('booking_id', booking.id)
      setGuestActivities((acts as unknown as GuestActivity[]) || [])
    } catch (err) {
      console.error('Error cargando consumos:', err)
    } finally {
      setLoadingTracking(false)
    }
  }

  // Desglose detallado calculado para el tracking en vivo
  const itemizedBreakdown = useMemo(() => {
    let lodging = trackedBooking ? Number(trackedBooking.total_amount) : 0
    let restaurantTotal = 0
    let inventoryExtrasTotal = 0
    let freeExtrasTotal = 0

    guestOrders.forEach(ord => {
      if (ord.order_type === 'dine_in' || ord.order_type === 'room_service' || ord.order_type === 'takeaway') {
        restaurantTotal += Number(ord.total_amount)
      } else if (ord.order_type === 'inventory_supply') {
        inventoryExtrasTotal += Number(ord.total_amount)
      } else {
        freeExtrasTotal += Number(ord.total_amount)
      }
    })

    return {
      lodging,
      restaurantTotal,
      inventoryExtrasTotal,
      freeExtrasTotal,
      grandTotal: lodging + restaurantTotal + inventoryExtrasTotal + freeExtrasTotal
    }
  }, [trackedBooking, guestOrders])

  const getCalculatedRoomPrice = (room: Room, useSeasonal: boolean = true): number => {
    let base = room.base_price || 0
    if (base === 0 && room.room_rates) {
      if (Array.isArray(room.room_rates)) base = room.room_rates[0]?.price_per_night || 0
      else base = room.room_rates.price_per_night || 0
    }

    if (useSeasonal && room.seasonal_offer_name) {
      if (room.seasonal_offer_type === 'percentage' && room.seasonal_offer_value) {
        return base * (1 - room.seasonal_offer_value / 100)
      } else if (room.seasonal_offer_type === 'fixed' && room.seasonal_offer_value) {
        return room.seasonal_offer_value
      }
    }

    if (room.discount_percentage && room.discount_percentage > 0) {
      return base * (1 - room.discount_percentage / 100)
    }

    return base
  }

  const getActiveRoomBooking = (roomId: string) => {
    return bookings.find(b => b.room_id === roomId && (b.status === 'checked_in' || b.status === 'confirmed'))
  }

  const getTimeRemaining = (checkOutDate: string) => {
    const diff = new Date(checkOutDate).getTime() - new Date().getTime()
    if (diff <= 0) return '⏰ Salida cumplida'
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(hours / 24)
    if (days > 0) return `Quedan ${days} días`
    return `Quedan aprox. ${hours} horas`
  }

  const handleCheckInAction = async (bookingId: string, roomId: string, existingPin?: string | null) => {
    if (!user) return
    setActionLoading(true)
    const pin = existingPin || Math.floor(1000 + Math.random() * 9000).toString()

    try {
      const { error: bError } = await supabase
        .from('bookings')
        .update({ status: 'checked_in', room_pin: pin, is_pin_configured: true })
        .eq('id', bookingId)
        .eq('tenant_id', user.tenant_id)

      if (bError) throw bError

      const { error: rError } = await supabase
        .from('rooms')
        .update({ status: 'occupied' })
        .eq('id', roomId)
        .eq('tenant_id', user.tenant_id)

      if (rError) throw rError

      showToast(`¡Check-in realizado! PIN asignado: ${pin}`)
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errObj = err as Error
      showToast(errObj.message || 'Error al procesar check-in.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCheckOutAction = async (bookingId: string, roomId: string) => {
    if (!user) return
    setActionLoading(true)

    try {
      const { error: bError } = await supabase
        .from('bookings')
        .update({ status: 'checked_out' })
        .eq('id', bookingId)
        .eq('tenant_id', user.tenant_id)

      if (bError) throw bError

      const { error: rError } = await supabase
        .from('rooms')
        .update({ status: 'cleaning' })
        .eq('id', roomId)
        .eq('tenant_id', user.tenant_id)

      if (rError) throw rError

      showToast('Check-out procesado. La unidad ha pasado a limpieza.')
      setTrackedBooking(null)
      setCheckoutConfirmOpen(false)
      setShowItemizedBreakdown(false)
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errObj = err as Error
      showToast(errObj.message || 'Error al procesar check-out.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleValidateCoupon = async (targetScope: 'alojamiento' | 'restaurante' | 'actividades') => {
    if (!couponCode.trim() || !user) {
      showToast('Escriba un código de cupón para validar.', 'error')
      return
    }

    try {
      const { data: coupon, error } = await supabase
        .from('coupons')
        .select('*')
        .eq('tenant_id', user.tenant_id)
        .eq('code', couponCode.trim().toUpperCase())
        .eq('is_active', true)
        .single()

      if (error || !coupon) {
        setAppliedCoupon(null)
        showToast('El cupón ingresado no es válido o ya expiró.', 'error')
        return
      }

      if (coupon.scope !== 'general' && coupon.scope !== targetScope) {
        setAppliedCoupon(null)
        showToast(`Este cupón es exclusivo para: ${coupon.scope.toUpperCase()}`, 'error')
        return
      }

      setAppliedCoupon(coupon as Coupon)
      showToast(`¡Cupón aplicado: ${coupon.description || coupon.code}!`)
    } catch (err: unknown) {
      const errObj = err as Error
      showToast(errObj.message || 'Error al validar el cupón.', 'error')
    }
  }

  const computedExpressTotal = useMemo(() => {
    if (!quickModalRoom) return 0
    const baseTotal = getCalculatedRoomPrice(quickModalRoom, applySeasonalRate) * nightsCount
    if (appliedCoupon && appliedCoupon.scope === 'alojamiento') {
      if (appliedCoupon.type === 'percentage') {
        return baseTotal * (1 - appliedCoupon.value / 100)
      } else {
        return Math.max(0, baseTotal - appliedCoupon.value)
      }
    }
    return baseTotal
  }, [quickModalRoom, applySeasonalRate, nightsCount, appliedCoupon])

  const handleQuickAssign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !quickModalRoom) return
    setActionLoading(true)

    try {
      let targetGuestId = selectedExistingGuestId

      if (assignMode === 'new' || !targetGuestId) {
        if (!qGuestName.trim() || !qGuestPhone.trim()) {
          throw new Error('Ingrese el nombre y teléfono del nuevo huésped.')
        }
        
        const { data: newGuest, error: gErr } = await supabase
          .from('guests')
          .insert({
            tenant_id: user.tenant_id,
            full_name: qGuestName.trim(),
            phone: qGuestPhone.trim(),
            email: qGuestEmail.trim() || null,
            document_id: qGuestDoc.trim() || null
          })
          .select()
          .single()

        if (gErr || !newGuest) throw gErr || new Error('No se pudo guardar el huésped.')
        targetGuestId = newGuest.id
      }

      const pin = Math.floor(1000 + Math.random() * 9000).toString()
      const today = new Date()
      const checkInStr = today.toISOString().split('T')[0]
      const outDate = new Date(today.getTime() + nightsCount * 86400000)
      const checkOutStr = outDate.toISOString().split('T')[0]

      const { error: bErr } = await supabase
        .from('bookings')
        .insert({
          tenant_id: user.tenant_id,
          guest_id: targetGuestId,
          room_id: quickModalRoom.id,
          check_in: checkInStr,
          check_out: checkOutStr,
          status: 'checked_in',
          total_amount: computedExpressTotal,
          room_pin: pin,
          is_pin_configured: true
        })

      if (bErr) throw bErr

      const { error: rErr } = await supabase
        .from('rooms')
        .update({ status: 'occupied' })
        .eq('id', quickModalRoom.id)
        .eq('tenant_id', user.tenant_id)

      if (rErr) throw rErr

      showToast(`¡Check-in express exitoso! PIN: ${pin} | Total: Q ${computedExpressTotal.toFixed(2)}`)
      setQuickModalRoom(null)
      setQGuestName('')
      setQGuestPhone('')
      setQGuestEmail('')
      setQGuestDoc('')
      setSelectedExistingGuestId('')
      setNightsCount(1)
      setCouponCode('')
      setAppliedCoupon(null)
      await fetchFrontDeskData(user.tenant_id)

    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error en asignación express', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleAddExtraCharge = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!trackedBooking || !user) return

    setActionLoading(true)
    try {
      let finalName = extraAmenityName.trim()
      let finalPrice = Number(extraAmenityPrice)

      if (extraChargeType === 'inventory') {
        const matchingItem = inventoryCatalog.find(i => i.id === extraInventoryItemId)
        if (!matchingItem) throw new Error('Seleccione un suministro de inventario válido.')
        finalName = `${matchingItem.name} (x${extraInventoryQty})`
        finalPrice = matchingItem.average_cost * extraInventoryQty
      }

      if (!finalName) throw new Error('El nombre o artículo de consumo no puede estar vacío.')

      if (appliedCoupon && appliedCoupon.scope === 'restaurante') {
        if (appliedCoupon.type === 'percentage') {
          finalPrice = finalPrice * (1 - appliedCoupon.value / 100)
        } else {
          finalPrice = Math.max(0, finalPrice - appliedCoupon.value)
        }
        showToast(`Cupón aplicado: -${appliedCoupon.value}`)
      }

      const newTotal = Number(trackedBooking.total_amount) + finalPrice

      const { error: updateErr } = await supabase
        .from('bookings')
        .update({ total_amount: newTotal })
        .eq('id', trackedBooking.id)
        .eq('tenant_id', user.tenant_id)

      if (updateErr) throw updateErr

      await supabase.from('orders').insert({
        tenant_id: user.tenant_id,
        booking_id: trackedBooking.id,
        order_type: extraChargeType === 'inventory' ? 'inventory_supply' : 'room_amenity_extra',
        status: 'delivered',
        total_amount: finalPrice
      })

      showToast(`¡Extra registrado: Q ${finalPrice.toFixed(2)}!`)
      setExtraAmenityName('')
      setExtraAmenityPrice(50)
      setExtraInventoryItemId('')
      setExtraInventoryQty(1)
      setAppliedCoupon(null)
      setCouponCode('')

      const updatedBooking = { ...trackedBooking, total_amount: newTotal }
      setTrackedBooking(updatedBooking)
      await loadGuestTracking(updatedBooking)
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error al registrar consumo extra', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDeleteGuest = async (guestId: string) => {
    if (!user) return
    const confirmed = window.confirm('¿Está seguro de eliminar este huésped del directorio?')
    if (!confirmed) return

    setActionLoading(true)
    try {
      const { error } = await supabase
        .from('guests')
        .delete()
        .eq('id', guestId)
        .eq('tenant_id', user.tenant_id)

      if (error) throw error

      showToast('Huésped eliminado con éxito.')
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errObj = err as Error
      showToast(errObj.message || 'No se pudo eliminar el huésped.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleEditRoom = (room: Room) => {
    setEditingRoomId(room.id)
    setRoomForm({
      room_number: room.room_number,
      room_type: room.room_type,
      is_event_saloon: room.is_event_saloon || false,
      capacity: room.capacity || 2,
      description: room.description || '',
      check_in_time: room.check_in_time || '15:00',
      check_out_time: room.check_out_time || '11:00',
      base_price: room.base_price || 150,
      discount_percentage: room.discount_percentage || 0,
      seasonal_offer_name: room.seasonal_offer_name || '',
      seasonal_offer_type: room.seasonal_offer_type || 'percentage',
      seasonal_offer_value: room.seasonal_offer_value || 0,
      amenities: room.amenities || []
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDeleteRoom = async (roomId: string) => {
    if (!user) return
    const confirmed = window.confirm('¿Está seguro de eliminar esta unidad habitacional?')
    if (!confirmed) return

    setActionLoading(true)
    try {
      const { error } = await supabase
        .from('rooms')
        .delete()
        .eq('id', roomId)
        .eq('tenant_id', user.tenant_id)

      if (error) throw error

      showToast('Unidad habitacional removida del sistema.')
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errObj = err as Error
      showToast(errObj.message || 'Error al eliminar unidad.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCreateNewGuestDirect = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !newGuestForm.full_name.trim()) return
    setActionLoading(true)

    try {
      const { error } = await supabase.from('guests').insert({
        tenant_id: user.tenant_id,
        full_name: newGuestForm.full_name.trim(),
        phone: newGuestForm.phone.trim(),
        email: newGuestForm.email.trim() || null,
        document_id: newGuestForm.document_id.trim() || null
      })

      if (error) throw error

      showToast('Huésped registrado exitosamente.')
      setNewGuestForm({ full_name: '', phone: '', email: '', document_id: '' })
      setNewGuestModalOpen(false)
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errObj = err as Error
      showToast(errObj.message || 'Error al añadir huésped.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleUpdateRoomForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !editingRoomId) return
    setActionLoading(true)

    try {
      const seasonalPrice = roomForm.seasonal_offer_type === 'percentage' 
        ? roomForm.base_price * (1 - roomForm.seasonal_offer_value / 100) 
        : roomForm.seasonal_offer_value

      const { error } = await supabase
        .from('rooms')
        .update({
          room_number: roomForm.room_number.trim(),
          room_type: roomForm.room_type,
          is_event_saloon: roomForm.is_event_saloon,
          capacity: roomForm.capacity,
          description: roomForm.description,
          check_in_time: roomForm.check_in_time,
          check_out_time: roomForm.check_out_time,
          base_price: roomForm.base_price,
          discount_percentage: roomForm.discount_percentage,
          seasonal_offer_name: roomForm.seasonal_offer_name,
          seasonal_offer_type: roomForm.seasonal_offer_type,
          seasonal_offer_value: roomForm.seasonal_offer_value,
          seasonal_offer_price: seasonalPrice,
          amenities: roomForm.amenities
        })
        .eq('id', editingRoomId)
        .eq('tenant_id', user.tenant_id)

      if (error) throw error

      showToast('Unidad habitacional actualizada correctamente.')
      setEditingRoomId(null)
      resetRoomForm()
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errObj = err as Error
      showToast(errObj.message || 'Error al actualizar unidad.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleSaveRoomForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setActionLoading(true)

    try {
      const seasonalPrice = roomForm.seasonal_offer_type === 'percentage' 
        ? roomForm.base_price * (1 - roomForm.seasonal_offer_value / 100) 
        : roomForm.seasonal_offer_value

      const { error } = await supabase
        .from('rooms')
        .insert({
          tenant_id: user.tenant_id,
          room_number: roomForm.room_number.trim(),
          room_type: roomForm.room_type,
          status: 'available',
          is_event_saloon: roomForm.is_event_saloon,
          capacity: roomForm.capacity,
          description: roomForm.description,
          check_in_time: roomForm.check_in_time,
          check_out_time: roomForm.check_out_time,
          base_price: roomForm.base_price,
          discount_percentage: roomForm.discount_percentage,
          seasonal_offer_name: roomForm.seasonal_offer_name,
          seasonal_offer_type: roomForm.seasonal_offer_type,
          seasonal_offer_value: roomForm.seasonal_offer_value,
          seasonal_offer_price: seasonalPrice,
          amenities: roomForm.amenities
        })

      if (error) throw error

      setSuccessModalOpen(true)
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errObj = err as Error
      showToast(errObj.message || 'Error al guardar unidad.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCreateFullBooking = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setActionLoading(true)

    try {
      const selectedRoom = rooms.find(r => r.id === newBookingForm.room_id)
      if (!selectedRoom) throw new Error('Seleccione una unidad válida.')

      const unitPrice = getCalculatedRoomPrice(selectedRoom, true)
      const total = unitPrice * newBookingForm.nights
      const pin = Math.floor(1000 + Math.random() * 9000).toString()

      const outDate = new Date(new Date(newBookingForm.check_in).getTime() + newBookingForm.nights * 86400000)
      const checkOutStr = outDate.toISOString().split('T')[0]

      const { error } = await supabase.from('bookings').insert({
        tenant_id: user.tenant_id,
        guest_id: newBookingForm.guest_id,
        room_id: newBookingForm.room_id,
        check_in: newBookingForm.check_in,
        check_out: checkOutStr,
        status: 'confirmed',
        total_amount: total,
        room_pin: pin,
        is_pin_configured: true
      })

      if (error) throw error

      showToast('Reserva global creada con éxito.')
      setNewBookingModalOpen(false)
      setNewBookingForm({ guest_id: '', room_id: '', check_in: '', nights: 1 })
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errObj = err as Error
      showToast(errObj.message || 'Error al crear reserva.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const resetRoomForm = () => {
    setRoomForm({
      room_number: '',
      room_type: 'Standard',
      is_event_saloon: false,
      capacity: 2,
      description: '',
      check_in_time: '15:00',
      check_out_time: '11:00',
      base_price: 150,
      discount_percentage: 0,
      seasonal_offer_name: '',
      seasonal_offer_type: 'percentage',
      seasonal_offer_value: 15,
      amenities: [
        { inventory_item_id: '', item: 'Toallas de baño', qty: 2 },
        { inventory_item_id: '', item: 'Jabón corporal', qty: 2 }
      ]
    })
  }

  const sortedAndFilteredGuests = useMemo(() => {
    let result = [...guests]
    if (searchQuery.trim()) {
      result = result.filter(g => 
        g.full_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        g.phone.includes(searchQuery) || 
        (g.email && g.email.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    }
    if (sortByRecurrence) {
      result.sort((a, b) => {
        const countA = guestRecurrenceMap[a.id] || 0
        const countB = guestRecurrenceMap[b.id] || 0
        return countB - countA
      })
    }
    return result
  }, [guests, searchQuery, sortByRecurrence, guestRecurrenceMap])

  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      const matchStatus = bookingFilterStatus === 'all' || b.status === bookingFilterStatus
      const guestName = b.guests?.full_name?.toLowerCase() || ''
      const roomNum = b.rooms?.room_number?.toLowerCase() || ''
      const matchQuery = guestName.includes(searchQuery.toLowerCase()) || roomNum.includes(searchQuery.toLowerCase())
      return matchStatus && matchQuery
    })
  }, [bookings, bookingFilterStatus, searchQuery])

  const filteredRooms = useMemo(() => {
    if (!searchQuery.trim()) return rooms
    return rooms.filter(r => 
      r.room_number.toLowerCase().includes(searchQuery.toLowerCase()) || 
      r.room_type.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [rooms, searchQuery])

  const extraInventoryCategoryFilterList = useMemo(() => {
    if (extraInventoryCategoryFilter === 'all') return inventoryCatalog
    return inventoryCatalog.filter(i => i.category.toLowerCase() === extraInventoryCategoryFilter.toLowerCase())
  }, [inventoryCatalog, extraInventoryCategoryFilter])

  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin'

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-100 text-slate-800'}`}>
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold animate-pulse">Cargando Front Desk Multitenant...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 p-4 sm:p-8 relative ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      <div className={`absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[140px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-indigo-900/10' : 'bg-indigo-300/20'}`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[160px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-emerald-900/10' : 'bg-emerald-300/15'}`} />

      {/* MODALES GENERALES */}
      {successModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn" onClick={(e) => { if (e.target === e.currentTarget) { setSuccessModalOpen(false); resetRoomForm(); setActiveTab('rooms'); }}} >
          <div className={`max-w-md w-full p-8 rounded-3xl border shadow-2xl text-center space-y-6 ${darkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-3xl">✨</div>
            <div>
              <h3 className="text-xl font-black">¡Unidad Registrada con Éxito!</h3>
              <p className="text-xs text-slate-400 mt-1">La unidad ya está disponible en el mapa del hotel.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => { setSuccessModalOpen(false); resetRoomForm(); }} className="py-3 rounded-xl font-bold text-xs text-white bg-emerald-600 hover:bg-emerald-500 shadow-lg transition">Sí, otra ➕</button>
              <button onClick={() => { setSuccessModalOpen(false); resetRoomForm(); setActiveTab('rooms'); }} className={`py-3 rounded-xl font-bold text-xs border transition ${darkMode ? 'bg-white/5 border-white/10 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>Ir a Unidades 🏨</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUEVA RESERVA GLOBAL */}
      {newBookingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn" onClick={(e) => { if (e.target === e.currentTarget) setNewBookingModalOpen(false); }}>
          <div className={`max-w-md w-full p-6 rounded-3xl border shadow-2xl ${darkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200'}`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">📅 Registrar Nueva Reserva</h3>
              <button onClick={() => setNewBookingModalOpen(false)} className="text-slate-400 hover:text-white font-bold">✕</button>
            </div>
            <form onSubmit={handleCreateFullBooking} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1">Huésped *</label>
                <select required value={newBookingForm.guest_id} onChange={e => setNewBookingForm({...newBookingForm, guest_id: e.target.value})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
                  <option value="">-- Seleccione huésped --</option>
                  {guests.map(g => <option key={g.id} value={g.id}>{g.full_name} ({g.phone})</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Unidad Disponible *</label>
                <select required value={newBookingForm.room_id} onChange={e => setNewBookingForm({...newBookingForm, room_id: e.target.value})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
                  <option value="">-- Seleccione unidad --</option>
                  {rooms.filter(r => r.status === 'available').map(r => <option key={r.id} value={r.id}>{r.room_number.toLowerCase()} ({r.room_type})</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Fecha de Check-In *</label>
                <input type="date" required value={newBookingForm.check_in} onChange={e => setNewBookingForm({...newBookingForm, check_in: e.target.value})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
              </div>
              <div>
                <label className="block font-bold mb-1">Número de Noches</label>
                <input type="number" min="1" required onWheel={e => e.currentTarget.blur()} value={newBookingForm.nights} onChange={e => setNewBookingForm({...newBookingForm, nights: parseInt(e.target.value) || 1})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
              </div>
              <button type="submit" disabled={actionLoading} className="w-full py-3 rounded-xl font-black text-xs text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg transition">Guardar Reserva 📅</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NUEVO HUÉSPED GLOBAL */}
      {newGuestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn" onClick={(e) => { if (e.target === e.currentTarget) setNewGuestModalOpen(false); }}>
          <div className={`max-w-md w-full p-6 rounded-3xl border shadow-2xl ${darkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200'}`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">👥 Registrar Nuevo Huésped</h3>
              <button onClick={() => setNewGuestModalOpen(false)} className="text-slate-400 hover:text-white font-bold">✕</button>
            </div>
            <form onSubmit={handleCreateNewGuestDirect} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1">Nombre Completo *</label>
                <input type="text" required value={newGuestForm.full_name} onChange={e => setNewGuestForm({...newGuestForm, full_name: e.target.value})} placeholder="Ej. Carlos Mendoza" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
              </div>
              <div>
                <label className="block font-bold mb-1">Teléfono *</label>
                <input type="text" required value={newGuestForm.phone} onChange={e => setNewGuestForm({...newGuestForm, phone: e.target.value})} placeholder="+502 ..." className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
              </div>
              <div>
                <label className="block font-bold mb-1">Correo Electrónico</label>
                <input type="email" value={newGuestForm.email} onChange={e => setNewGuestForm({...newGuestForm, email: e.target.value})} placeholder="correo@ejemplo.com" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
              </div>
              <div>
                <label className="block font-bold mb-1">Documento ID / DPI / Pasaporte</label>
                <input type="text" value={newGuestForm.document_id} onChange={e => setNewGuestForm({...newGuestForm, document_id: e.target.value})} placeholder="Número de documento" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
              </div>
              <button type="submit" disabled={actionLoading} className="w-full py-3 rounded-xl font-black text-xs text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg transition">Guardar Huésped 👥</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ASIGNACIÓN EXPRESS CON CUPÓN */}
      {quickModalRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn" onClick={(e) => { if (e.target === e.currentTarget) setQuickModalRoom(null); }} >
          <div className={`max-w-md w-full p-6 rounded-3xl border shadow-2xl ${darkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">⚡ Check-In: {quickModalRoom.room_number.toLowerCase()}</h3>
              <button onClick={() => setQuickModalRoom(null)} className="text-slate-400 hover:text-white font-bold">✕</button>
            </div>

            <form onSubmit={handleQuickAssign} className="space-y-4 text-xs">
              
              <div className="flex gap-2 p-1 rounded-xl bg-black/20 border border-white/5">
                <button type="button" onClick={() => setAssignMode('existing')} className={`flex-1 py-2 rounded-lg font-bold transition ${assignMode === 'existing' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>Huésped Registrado</button>
                <button type="button" onClick={() => setAssignMode('new')} className={`flex-1 py-2 rounded-lg font-bold transition ${assignMode === 'new' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>Nuevo Huésped</button>
              </div>

              {assignMode === 'existing' ? (
                <div>
                  <label className="block font-bold mb-1">Seleccionar Huésped *</label>
                  <select required value={selectedExistingGuestId} onChange={e => setSelectedExistingGuestId(e.target.value)} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
                    <option value="">-- Seleccione del directorio --</option>
                    {guests.map(g => <option key={g.id} value={g.id}>{g.full_name} ({g.phone})</option>)}
                  </select>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold mb-1">Nombre Completo *</label>
                    <input type="text" required value={qGuestName} onChange={e => setQGuestName(e.target.value)} placeholder="Ej. Carlos Mendoza" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Teléfono *</label>
                    <input type="text" required value={qGuestPhone} onChange={e => setQGuestPhone(e.target.value)} placeholder="+502 ..." className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Correo Electrónico</label>
                    <input type="email" value={qGuestEmail} onChange={e => setQGuestEmail(e.target.value)} placeholder="correo@ejemplo.com" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Documento ID / DPI / Pasaporte</label>
                    <input type="text" value={qGuestDoc} onChange={e => setQGuestDoc(e.target.value)} placeholder="Número de documento" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold mb-1">Número de Noches *</label>
                <input type="number" min="1" required onWheel={e => e.currentTarget.blur()} value={nightsCount} onChange={e => setNightsCount(parseInt(e.target.value) || 1)} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
              </div>

              {quickModalRoom.seasonal_offer_name && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300">
                  <input type="checkbox" id="seasonToggle" checked={applySeasonalRate} onChange={e => setApplySeasonalRate(e.target.checked)} className="w-4 h-4 rounded text-amber-500" />
                  <label htmlFor="seasonToggle" className="cursor-pointer font-bold">Aplicar oferta: {quickModalRoom.seasonal_offer_name} (Q {getCalculatedRoomPrice(quickModalRoom, true).toFixed(2)}/noche)</label>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-black/20 border border-white/5 space-y-2">
                <label className="block font-extrabold text-indigo-400">¿Posee cupón de descuento?</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={couponCode} 
                    onChange={e => setCouponCode(e.target.value)}
                    placeholder="Código (Ej: QUETZAL15)" 
                    className={`flex-1 px-3 py-2 rounded-lg border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'}`}
                  />
                  <button type="button" onClick={() => handleValidateCoupon('alojamiento')} className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white font-bold transition">Validar</button>
                </div>
                {appliedCoupon && (
                  <p className="text-[10px] text-emerald-400 font-bold">
                    Cupón {appliedCoupon.code} aplicado: {appliedCoupon.description || appliedCoupon.code}
                  </p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 space-y-0.5">
                <p>Tarifa unitaria: Q {getCalculatedRoomPrice(quickModalRoom, applySeasonalRate).toFixed(2)}</p>
                <p className="font-extrabold text-sm">Total a pagar: Q {computedExpressTotal.toFixed(2)}</p>
              </div>

              <button type="submit" disabled={actionLoading} className="w-full py-3.5 rounded-xl font-black text-xs text-white bg-gradient-to-r from-indigo-600 to-emerald-500 shadow-lg transition">
                {actionLoading ? 'Procesando check-in...' : 'Confirmar Check-In Inmediato 🛎...'}
              </button>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 p-4 rounded-2xl shadow-2xl backdrop-blur-md border animate-bounce ${
          toast.type === 'success' ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
        }`}>
          <span>{toast.type === 'success' ? '✅' : '❌'}</span>
          <span className="text-sm font-bold">{toast.message}</span>
        </div>
      )}

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        
        {/* HEADER */}
        <header className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 rounded-3xl backdrop-blur-2xl border shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/70 border-slate-200'}`}>
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl bg-gradient-to-tr from-indigo-600 to-emerald-500 text-white shadow-md">
              🛎️
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight">Recepción Pro & Front Desk</h1>
              <p className="text-xs sm:text-sm mt-0.5 text-slate-400 font-medium">
                Operador: <span className="text-indigo-400 font-bold">{user?.full_name}</span> • Rol: {user?.role}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input 
              type="text" 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
              placeholder="Buscar unidad o huésped..." 
              className={`px-4 py-2.5 rounded-xl text-xs border w-48 sm:w-64 ${darkMode ? 'bg-white/[0.03] border-white/10 text-white' : 'bg-white border-slate-200'}`} 
            />
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className={`p-3 rounded-xl border text-xs font-bold ${darkMode ? 'bg-white/5 border-white/10 text-yellow-300' : 'bg-slate-100 border-slate-200 text-slate-700'}`}
            >
              {darkMode ? '☀️ Claro' : '🌙 Oscuro'}
            </button>
            <button 
              onClick={async () => { await supabase.auth.signOut(); router.push('/login'); }}
              className="px-4 py-3 rounded-xl font-bold text-xs bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-600 hover:text-white transition"
            >
              Salir
            </button>
          </div>
        </header>

        {/* TABS DE CONTROL */}
        <div className={`flex flex-wrap gap-2 p-1.5 rounded-2xl border ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-slate-200/60 border-slate-200'}`}>
          <button onClick={() => { setActiveTab('rooms'); setSearchQuery(''); }} className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'rooms' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}>
            🏨 Unidades (Mapa & Tracking)
          </button>
          <button onClick={() => { setActiveTab('bookings'); setSearchQuery(''); }} className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'bookings' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}>
            📅 Reservas & Check-In/Out
          </button>
          <button onClick={() => { setActiveTab('guests'); setSearchQuery(''); }} className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'guests' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}>
            👥 Huéspedes & Frecuencia
          </button>
          {isAdmin && (
            <button onClick={() => { setActiveTab('admin-rooms'); setSearchQuery(''); }} className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'admin-rooms' ? 'bg-emerald-600 text-white shadow-lg' : 'text-emerald-400 hover:bg-emerald-500/10'}`}>
              ⚙️ Gestión de Unidades & Tarifas
            </button>
          )}
        </div>

        {/* TAB 1: UNIDADES (MAPA) */}
        {activeTab === 'rooms' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <h2 className="text-xl font-extrabold tracking-wide">Distribución de Habitaciones</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredRooms.map((room) => {
                  const activeBooking = getActiveRoomBooking(room.id)
                  const isOccupied = room.status === 'occupied'

                  const colors = {
                    available: darkMode ? 'bg-emerald-950/20 border-emerald-500/30 hover:border-emerald-500' : 'bg-emerald-50 border-emerald-200 hover:border-emerald-400',
                    occupied: darkMode ? 'bg-indigo-950/30 border-indigo-500/40 hover:border-indigo-400' : 'bg-blue-50 border-blue-300 hover:border-blue-400',
                    cleaning: darkMode ? 'bg-amber-950/20 border-amber-500/30 hover:border-amber-500' : 'bg-amber-50 border-amber-200 hover:border-amber-400',
                    maintenance: darkMode ? 'bg-rose-950/20 border-rose-500/30 hover:border-rose-500' : 'bg-rose-50 border-rose-200 hover:border-rose-400',
                  }

                  return (
                    <div 
                      key={room.id}
                      onClick={() => {
                        if (isOccupied && activeBooking) {
                          loadGuestTracking(activeBooking)
                        } else if (room.status === 'available') {
                          setQuickModalRoom(room)
                        }
                      }}
                      className={`p-5 rounded-3xl border cursor-pointer transition-all duration-300 shadow-sm flex flex-col justify-between ${colors[room.status]}`}
                    >
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              {room.is_event_saloon ? '🎉 Salón' : '🛏️ Hospedaje'}
                            </span>
                            <h3 className="text-xl font-black capitalize">{room.room_number.toLowerCase()}</h3>
                          </div>
                          <span className={`text-[10px] px-2.5 py-1 rounded-lg uppercase font-bold border ${
                            room.status === 'available' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                            room.status === 'occupied' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                            room.status === 'cleaning' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                            'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          }`}>
                            {room.status}
                          </span>
                        </div>

                        {isOccupied && activeBooking ? (
                          <div className="mt-3 p-3 rounded-2xl bg-black/30 border border-white/10 text-xs">
                            <p className="font-extrabold text-indigo-300">👤 {activeBooking.guests?.full_name}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">⏳ {getTimeRemaining(activeBooking.check_out)}</p>
                            <p className="text-[10px] text-emerald-400 font-bold mt-1">👉 Ver consumos y control en panel derecho</p>
                          </div>
                        ) : (
                          <div className="mt-3 text-xs text-slate-400 space-y-1">
                            <p>Categoría: <strong className="text-white">{room.room_type}</strong></p>
                            <p>Tarifa Base: <strong className="text-emerald-400">Q {getCalculatedRoomPrice(room, false).toFixed(2)}</strong></p>
                            {room.seasonal_offer_name ? (
                              <p className="text-amber-400 text-[10px] font-bold">🔥 Ofertas activas: Q {getCalculatedRoomPrice(room, true).toFixed(2)}</p>
                            ) : null}
                            {room.status === 'available' && (
                              <p className="text-[10px] text-indigo-400 font-bold pt-1">⚡ Click para Check-In Express</p>
                            )}
                          </div>
                        )}
                      </div>

                      {room.amenities && room.amenities.length > 0 && (
                        <div className="mt-4 pt-2 border-t border-white/5 flex flex-wrap gap-1">
                          {room.amenities.map((am, idx) => (
                            <span key={idx} className="text-[9px] px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                              {am.item}: {am.qty}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* TRACKING SIDEBAR & DESGLOSE EN VIVO */}
            <div>
              <div className={`p-6 rounded-3xl border shadow-xl sticky top-6 ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
                <h3 className="text-lg font-bold mb-3">📡 Tracking & Consumos en Vivo</h3>
                
                {trackedBooking ? (
                  <div className="space-y-4 text-xs">
                    
                    {/* TARJETA RESUMEN CLICKABLE PARA DESGLOSE */}
                    <div 
                      onClick={() => setShowItemizedBreakdown(!showItemizedBreakdown)}
                      className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 cursor-pointer hover:border-indigo-400 transition"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-bold text-sm text-indigo-400">{trackedBooking.guests?.full_name}</p>
                          <p className="text-slate-400 mt-0.5">Ubicación: <span className="capitalize">{trackedBooking.rooms?.room_number.toLowerCase()}</span></p>
                          <p className="text-slate-400">PIN: <span className="font-mono text-white font-bold">{trackedBooking.room_pin || 'N/A'}</span></p>
                        </div>
                        <span className="text-[10px] font-bold underline text-indigo-300">
                          {showItemizedBreakdown ? 'Ocultar Desglose 🔼' : 'Ver Desglose 🔽'}
                        </span>
                      </div>
                      <div className="mt-2 pt-2 border-t border-indigo-500/20 flex justify-between items-center">
                        <span className="text-slate-300">Total Acumulado:</span>
                        <span className="text-emerald-400 font-black text-sm">Q {itemizedBreakdown.grandTotal.toFixed(2)}</span>
                      </div>
                    </div>

                    {/* ACORDEÓN DE DESGLOSE DETALLADO */}
                    {showItemizedBreakdown && (
                      <div className={`p-3 rounded-2xl border space-y-2 animate-fadeIn text-[11px] ${darkMode ? 'bg-black/30 border-white/10' : 'bg-slate-100 border-slate-300'}`}>
                        <p className="font-extrabold text-indigo-300 border-b border-white/5 pb-1">📑 Desglose de Cuenta</p>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Hospedaje base / Noches:</span>
                          <span className="font-bold">Q {itemizedBreakdown.lodging.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Restaurante / Comandas:</span>
                          <span className="font-bold text-amber-400">Q {itemizedBreakdown.restaurantTotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Insumos de Inventario (Extras):</span>
                          <span className="font-bold text-emerald-400">Q {itemizedBreakdown.inventoryExtrasTotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Cargos Libres / Varios:</span>
                          <span className="font-bold text-purple-400">Q {itemizedBreakdown.freeExtrasTotal.toFixed(2)}</span>
                        </div>
                      </div>
                    )}

                    {/* CONTROL DE CHECK-OUT CON DESGLOSE PREVIO */}
                    <div className="p-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 space-y-2">
                      <h4 className="font-bold text-rose-400">🚪 Salida / Check-Out</h4>
                      {checkoutConfirmOpen ? (
                        <div className="space-y-2">
                          <p className="text-[10px] text-slate-300">¿Liquidar cuenta total de <strong>Q {itemizedBreakdown.grandTotal.toFixed(2)}</strong> y liberar unidad?</p>
                          <div className="grid grid-cols-2 gap-2">
                            <button 
                              type="button" 
                              onClick={() => handleCheckOutAction(trackedBooking.id, trackedBooking.room_id)}
                              className="py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-[10px] transition"
                            >
                              Sí, Liquidar
                            </button>
                            <button 
                              type="button" 
                              onClick={() => setCheckoutConfirmOpen(false)}
                              className="py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg text-[10px] transition"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button 
                          type="button" 
                          onClick={() => setCheckoutConfirmOpen(true)}
                          className="w-full py-2 bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white font-bold rounded-xl transition text-[11px] border border-rose-500/30"
                        >
                          Procesar Check-Out & Liquidación
                        </button>
                      )}
                    </div>

                    {/* FORMULARIO CARGO EXTRA */}
                    <form onSubmit={handleAddExtraCharge} className={`p-3.5 rounded-2xl border space-y-3 ${darkMode ? 'bg-black/20 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                      <h4 className="font-bold text-amber-400">➕ Registrar Cargo Adicional</h4>
                      
                      <div className="flex gap-2 p-1 rounded-lg bg-black/20 border border-white/5">
                        <button type="button" onClick={() => setExtraChargeType('free')} className={`flex-1 py-1 rounded text-[10px] font-bold ${extraChargeType === 'free' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>Libre</button>
                        <button type="button" onClick={() => setExtraChargeType('inventory')} className={`flex-1 py-1 rounded text-[10px] font-bold ${extraChargeType === 'inventory' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>Inventario</button>
                      </div>

                      {extraChargeType === 'free' ? (
                        <div className="space-y-2">
                          <input 
                            type="text" 
                            required
                            value={extraAmenityName}
                            onChange={e => setExtraAmenityName(e.target.value)}
                            placeholder="Descripción (Ej: Reparación, Minibar)"
                            className={`w-full px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200'}`}
                          />
                          <input 
                            type="number" 
                            step="0.01" 
                            min="0"
                            required
                            onWheel={e => e.currentTarget.blur()}
                            value={extraAmenityPrice}
                            onChange={e => setExtraAmenityPrice(parseFloat(e.target.value) || 0)}
                            placeholder="Precio (Q)"
                            className={`w-full px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200'}`}
                          />
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-[10px] text-slate-400">
                            <span>Filtrar Insumo:</span>
                            <select 
                              value={extraInventoryCategoryFilter}
                              onChange={e => setExtraInventoryCategoryFilter(e.target.value)}
                              className={`px-1 py-0.5 rounded border text-[10px] ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200'}`}
                            >
                              <option value="all">Todos</option>
                              <option value="housekeeping">Ama de Llaves</option>
                              <option value="bar">Bar / Bebidas</option>
                              <option value="general">Servicios</option>
                            </select>
                          </div>
                          
                          <select
                            required
                            value={extraInventoryItemId}
                            onChange={e => setExtraInventoryItemId(e.target.value)}
                            className={`w-full px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'}`}
                          >
                            <option value="">-- Seleccionar insumo --</option>
                            {extraInventoryCategoryFilterList.map(i => {
                              const stock = itemStockMap[i.id] || 0
                              return (
                                <option key={i.id} value={i.id}>
                                  {i.name} (Q {Number(i.average_cost).toFixed(2)}) [Stock: {stock}]
                                </option>
                              )
                            })}
                          </select>

                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400">Cantidad:</span>
                            <input 
                              type="number" 
                              min="1"
                              required
                              onWheel={e => e.currentTarget.blur()}
                              value={extraInventoryQty}
                              onChange={e => setExtraInventoryQty(parseInt(e.target.value) || 1)}
                              className={`w-20 px-3 py-1.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200'}`}
                            />
                          </div>
                        </div>
                      )}

                      {/* CUPONES EN CARGOS EXTRAS */}
                      <div className="pt-2 border-t border-white/5 space-y-1">
                        <div className="flex gap-1">
                          <input 
                            type="text" 
                            value={couponCode} 
                            onChange={e => setCouponCode(e.target.value)}
                            placeholder="Cupón (Opcional)" 
                            className={`flex-1 px-2 py-1.5 rounded-lg border text-[11px] ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'}`}
                          />
                          <button type="button" onClick={() => handleValidateCoupon('restaurante')} className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white font-bold text-[10px] transition">Aplicar</button>
                        </div>
                        {appliedCoupon && (
                          <p className="text-[9px] text-emerald-400 font-bold">Cupón {appliedCoupon.code} aplicado al consumo.</p>
                        )}
                      </div>

                      <button type="submit" disabled={actionLoading} className="w-full py-2.5 rounded-xl font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition">
                        Registrar Cargo Extra
                      </button>
                    </form>

                    {loadingTracking ? (
                      <p className="text-center py-2 text-slate-400 animate-pulse">Sincronizando comanda...</p>
                    ) : (
                      <div className="space-y-2">
                        <div className={`p-2.5 rounded-xl border ${darkMode ? 'bg-black/20 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                          <h5 className="font-bold mb-1 text-amber-300">🍔 Cargos & Restaurante ({guestOrders.length})</h5>
                          {guestOrders.length === 0 ? <p className="text-slate-500 text-[10px]">Sin pedidos en la estancia.</p> : (
                            <ul className="space-y-1">
                              {guestOrders.map(ord => (
                                <li key={ord.id} className="flex justify-between text-[10px]">
                                  <span>{ord.order_type} ({ord.status})</span>
                                  <span className="font-bold text-emerald-400">Q {ord.total_amount.toFixed(2)}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className={`p-2.5 rounded-xl border ${darkMode ? 'bg-black/20 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                          <h5 className="font-bold mb-1 text-indigo-300">🧗 Excursiones & Tours ({guestActivities.length})</h5>
                          {guestActivities.length === 0 ? <p className="text-slate-500 text-[10px]">Sin actividades agendadas.</p> : (
                            <ul className="space-y-1">
                              {guestActivities.map(act => (
                                <li key={act.id} className="flex justify-between text-[10px]">
                                  <span>{act.activities?.title || 'Tour'}</span>
                                  <span className="font-bold text-indigo-400">{act.status}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}

                    <button onClick={() => setTrackedBooking(null)} className="w-full py-2 rounded-xl border border-white/10 text-slate-400 hover:text-white transition">
                      Cerrar Tracking
                    </button>
                  </div>
                ) : (
                  <p className="text-slate-400 text-xs py-8 text-center border border-dashed border-white/10 rounded-2xl">
                    Haz clic en una <strong>habitación ocupada</strong> para desplegar la liquidación de consumos y comanda en vivo.
                  </p>
                )}
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: GESTIÓN DE RESERVAS */}
        {activeTab === 'bookings' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <h2 className="text-xl font-extrabold tracking-wide">Gestión de Reserva y Hospedaje</h2>
              <div className="flex gap-2 w-full sm:w-auto">
                <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Buscar reserva..." className={`px-4 py-2.5 rounded-xl text-xs border w-full sm:w-52 ${darkMode ? 'bg-white/[0.03] border-white/10 text-white' : 'bg-white border-slate-200'}`} />
                <select value={bookingFilterStatus} onChange={e => setBookingFilterStatus(e.target.value)} className={`px-3 py-2.5 rounded-xl text-xs border ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200'}`}>
                  <option value="all">Todos los Estados</option>
                  <option value="confirmed">Confirmadas</option>
                  <option value="checked_in">Checked-In (En Casa)</option>
                  <option value="checked_out">Checked-Out</option>
                  <option value="cancelled">Canceladas</option>
                </select>
                <button onClick={() => setNewBookingModalOpen(true)} className="px-4 py-2.5 rounded-xl font-bold text-xs bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg transition shrink-0">
                  ➕ Asignar Reserva
                </button>
              </div>
            </div>

            <div className={`rounded-3xl overflow-hidden border shadow-xl ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200'}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className={`border-b uppercase font-extrabold ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600'}`}>
                      <th className="p-4">Huésped</th>
                      <th className="p-4">Unidad</th>
                      <th className="p-4">Periodo</th>
                      <th className="p-4">PIN Acceso</th>
                      <th className="p-4">Total</th>
                      <th className="p-4">Estado</th>
                      <th className="p-4 text-center">Acción Operativa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-medium">
                    {filteredBookings.length === 0 ? (
                      <tr><td colSpan={7} className="p-8 text-center text-slate-500">No se encontraron reservas cargadas.</td></tr>
                    ) : filteredBookings.map(b => (
                      <tr key={b.id} className={darkMode ? 'hover:bg-white/[0.01]' : 'hover:bg-slate-50'}>
                        <td className="p-4">
                          <p className="font-bold">{b.guests?.full_name}</p>
                          <p className="text-[10px] text-slate-400">{b.guests?.phone}</p>
                        </td>
                        <td className="p-4 text-indigo-400 font-bold capitalize">{b.rooms?.room_number.toLowerCase()}</td>
                        <td className="p-4">{new Date(b.check_in).toLocaleDateString()} ➔ {new Date(b.check_out).toLocaleDateString()}</td>
                        <td className="p-4 font-mono font-bold text-amber-400">{b.room_pin || '---'}</td>
                        <td className="p-4 text-emerald-400 font-bold">Q {b.total_amount.toFixed(2)}</td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-full uppercase text-[9px] font-extrabold ${
                            b.status === 'checked_in' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                            b.status === 'checked_out' ? 'bg-slate-500/10 text-slate-400 border border-slate-500/20' :
                            b.status === 'confirmed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                            'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}>
                            {b.status}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex justify-center gap-1.5">
                            {b.status === 'confirmed' && (
                              <button 
                                disabled={actionLoading}
                                onClick={() => handleCheckInAction(b.id, b.room_id, b.room_pin)} 
                                className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-black hover:bg-emerald-400 transition"
                              >
                                Check-In
                              </button>
                            )}
                            {b.status === 'checked_in' && (
                              <button 
                                disabled={actionLoading}
                                onClick={() => handleCheckOutAction(b.id, b.room_id)} 
                                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-black hover:bg-indigo-500 transition"
                              >
                                Check-Out
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DIRECTORIO DE HUÉSPEDES (CON GASTO ACUMULADO Y DESGLOSE) */}
        {activeTab === 'guests' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h2 className="text-xl font-extrabold tracking-wide">Directorio de Huéspedes & Historial Financiero</h2>
                <p className="text-xs text-slate-400 mt-1">Ranking VIP por recurrencia y resumen de gasto histórico acumulado en Quetzales.</p>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <div className="flex items-center gap-2 p-2 rounded-xl bg-black/20 border border-white/5 text-xs">
                  <input 
                    type="checkbox" 
                    id="recSort" 
                    checked={sortByRecurrence} 
                    onChange={e => setSortByRecurrence(e.target.checked)} 
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <label htmlFor="recSort" className="font-bold select-none cursor-pointer">Ordenar por Ranking VIP ⭐</label>
                </div>
                
                <button onClick={() => setNewGuestModalOpen(true)} className="px-4 py-2 rounded-xl font-bold text-xs bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg transition shrink-0">
                  ➕ Registrar Huésped
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {sortedAndFilteredGuests.map(g => {
                const recurrenceCount = guestRecurrenceMap[g.id] || 0
                const financials = guestFinancialSummary[g.id] || { totalSpent: 0, lodging: 0, restaurant: 0, activities: 0, extras: 0 }
                return (
                  <div key={g.id} className={`p-5 rounded-3xl border flex flex-col justify-between ${
                    darkMode ? 'bg-white/[0.03] border-white/10 hover:border-indigo-500/20' : 'bg-white border-slate-200 shadow-sm hover:border-indigo-300'
                  } transition-all duration-300`}>
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="font-black text-base">{g.full_name}</h4>
                        {recurrenceCount >= 2 && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/25 font-black animate-pulse">
                            ⭐ VIP x{recurrenceCount}
                          </span>
                        )}
                      </div>
                      
                      <div className="text-xs text-slate-400 space-y-1 mt-2">
                        <p>📞 Teléfono: <strong className="text-white">{g.phone}</strong></p>
                        <p>✉️ Email: <strong className="text-white">{g.email || 'N/A'}</strong></p>
                      </div>

                      {/* RESUMEN FINANCIERO HISTÓRICO */}
                      <div className={`mt-4 p-3 rounded-2xl border text-xs space-y-1 ${darkMode ? 'bg-black/30 border-white/5' : 'bg-slate-100 border-slate-200'}`}>
                        <div className="flex justify-between font-bold text-emerald-400 border-b border-white/5 pb-1 mb-1">
                          <span>Gasto Total Acumulado:</span>
                          <span>Q {financials.totalSpent.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-400">
                          <span>• Hospedaje / Estancias:</span>
                          <span className="font-semibold text-white">Q {financials.lodging.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-400">
                          <span>• Restaurante & Consumos:</span>
                          <span className="font-semibold text-amber-400">Q {financials.restaurant.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-400">
                          <span>• Actividades & Extras:</span>
                          <span className="font-semibold text-purple-400">Q {(financials.activities + financials.extras).toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-white/5 flex gap-2">
                      <button
                        onClick={() => handleDeleteGuest(g.id)}
                        className="flex-1 py-1.5 rounded-lg text-[11px] font-bold border border-rose-500/20 hover:bg-rose-500 hover:text-white text-rose-400 transition"
                      >
                        Remover del Directorio ✕
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* TAB 4: ADMINISTRACIÓN DE UNIDADES */}
        {activeTab === 'admin-rooms' && isAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadeIn">
            
            <div className="lg:col-span-5">
              <div className={`p-6 rounded-3xl border shadow-xl sticky top-6 ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
                <div className="flex justify-between items-center mb-1">
                  <h2 className="text-lg font-black">
                    {editingRoomId ? '✍️ Editar Unidad Habitacional' : '⚙️ Configurar Nueva Unidad'}
                  </h2>
                  {editingRoomId && (
                    <button 
                      onClick={() => { setEditingRoomId(null); resetRoomForm(); }} 
                      className="text-rose-400 text-xs font-bold"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-400 mb-6">Asigne las tarifas y relacione los suministros de inventario.</p>

                <form onSubmit={editingRoomId ? handleUpdateRoomForm : handleSaveRoomForm} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold mb-1">Identificador de la Unidad *</label>
                    <input type="text" required value={roomForm.room_number} onChange={e => setRoomForm({...roomForm, room_number: e.target.value})} placeholder="Ej. mirador" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold mb-1">Tipo de Alojamiento</label>
                      <input type="text" value={roomForm.room_type} onChange={e => setRoomForm({...roomForm, room_type: e.target.value})} placeholder="Ej. Suite" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Capacidad (Personas)</label>
                      <input type="number" min="1" onWheel={e => e.currentTarget.blur()} value={roomForm.capacity} onChange={e => setRoomForm({...roomForm, capacity: parseInt(e.target.value) || 1})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold mb-1">Tarifa Base por Noche (Q) *</label>
                    <input type="number" step="0.01" min="0" required onWheel={e => e.currentTarget.blur()} value={roomForm.base_price} onChange={e => setRoomForm({...roomForm, base_price: parseFloat(e.target.value) || 0})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                  </div>

                  <div className="p-3 rounded-2xl bg-black/20 border border-white/5 space-y-2">
                    <p className="font-bold text-amber-400">Promoción / Oferta de Temporada</p>
                    <input type="text" value={roomForm.seasonal_offer_name} onChange={e => setRoomForm({...roomForm, seasonal_offer_name: e.target.value})} placeholder="Nombre de la Oferta" className={`w-full px-3 py-2 rounded-xl border text-[11px] ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200'}`} />
                    <div className="grid grid-cols-2 gap-2">
                      <select value={roomForm.seasonal_offer_type} onChange={e => setRoomForm({...roomForm, seasonal_offer_type: e.target.value as 'fixed' | 'percentage'})} className={`px-2 py-2 rounded-xl border text-[11px] ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200'}`}>
                        <option value="percentage">Porcentaje (%)</option>
                        <option value="fixed">Precio Fijo (Q)</option>
                      </select>
                      <input type="number" step="0.01" value={roomForm.seasonal_offer_value} onChange={e => setRoomForm({...roomForm, seasonal_offer_value: parseFloat(e.target.value) || 0})} placeholder="Valor" className={`px-2 py-2 rounded-xl border text-[11px] ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200'}`} />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <label className="block font-bold text-indigo-400">Suministros del Inventario Vinculados</label>
                    {roomForm.amenities.map((am, idx) => (
                      <div key={idx} className="flex gap-2 items-center">
                        <select 
                          value={am.inventory_item_id || ''}
                          onChange={e => {
                            const val = e.target.value
                            const match = inventoryCatalog.find(i => i.id === val)
                            const updated = [...roomForm.amenities]
                            updated[idx].inventory_item_id = val
                            if (match) updated[idx].item = match.name
                            setRoomForm({...roomForm, amenities: updated})
                          }}
                          className={`flex-1 px-2.5 py-2 rounded-xl border text-[11px] ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                        >
                          <option value="">-- Seleccionar insumo --</option>
                          {inventoryCatalog.map(inv => <option key={inv.id} value={inv.id}>{inv.name}</option>)}
                        </select>
                        <input 
                          type="number" 
                          min="1"
                          value={am.qty}
                          onChange={e => {
                            const updated = [...roomForm.amenities]
                            updated[idx].qty = parseInt(e.target.value) || 1
                            setRoomForm({...roomForm, amenities: updated})
                          }}
                          className="w-14 px-2 py-2 rounded-xl border text-[11px] text-center bg-slate-950 border-white/10 text-white"
                        />
                        <button type="button" onClick={() => setRoomForm({...roomForm, amenities: roomForm.amenities.filter((_, i) => i !== idx)})} className="text-rose-400 text-xs">✕</button>
                      </div>
                    ))}
                    <button type="button" onClick={() => setRoomForm({...roomForm, amenities: [...roomForm.amenities, { inventory_item_id: '', item: '', qty: 1 }]})} className="text-[10px] text-indigo-300 font-bold underline">+ Añadir Suministro</button>
                  </div>

                  <button type="submit" disabled={actionLoading} className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 font-black text-white transition">
                    {actionLoading ? 'Procesando...' : editingRoomId ? 'Actualizar Cambios 💾' : 'Guardar Unidad Habitacional 💾'}
                  </button>
                </form>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <h3 className="text-lg font-extrabold tracking-wide">Directorio de Unidades del Hotel</h3>
              <div className="space-y-3">
                {rooms.map(r => (
                  <div key={r.id} className={`p-4 rounded-2xl border flex justify-between items-center ${darkMode ? 'bg-white/[0.01] border-white/5' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div>
                      <p className="font-bold text-sm capitalize">Unidad: {r.room_number.toLowerCase()}</p>
                      <p className="text-xs text-slate-400 mt-0.5">Tipo: {r.room_type} | Q {r.base_price?.toFixed(2)} por noche</p>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleEditRoom(r)}
                        className="px-3 py-1.5 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 hover:text-white rounded-lg text-xs font-bold transition"
                      >
                        Editar
                      </button>
                      <button 
                        onClick={() => handleDeleteRoom(r.id)}
                        className="px-3 py-1.5 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white rounded-lg text-xs font-bold transition"
                      >
                        Baja ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  )
}
