'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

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
  activities: { title: string } | null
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

  // Tracking
  const [trackedBooking, setTrackedBooking] = useState<Booking | null>(null)
  const [guestOrders, setGuestOrders] = useState<GuestOrder[]>([])
  const [guestActivities, setGuestActivities] = useState<GuestActivity[]>([])
  const [loadingTracking, setLoadingTracking] = useState(false)

  // Asignación Express Mejorada
  const [quickModalRoom, setQuickModalRoom] = useState<Room | null>(null)
  const [assignMode, setAssignMode] = useState<'existing' | 'new'>('existing')
  const [selectedExistingGuestId, setSelectedExistingGuestId] = useState('')
  const [qGuestName, setQGuestName] = useState('')
  const [qGuestPhone, setQGuestPhone] = useState('')
  const [qGuestEmail, setQGuestEmail] = useState('')
  const [qGuestDoc, setQGuestDoc] = useState('')
  const [nightsCount, setNightsCount] = useState<number>(1)
  const [applySeasonalRate, setApplySeasonalRate] = useState(true)

  // Modales adicionales
  const [newBookingModalOpen, setNewBookingModalOpen] = useState(false)
  const [newGuestModalOpen, setNewGuestModalOpen] = useState(false)
  const [newGuestForm, setNewGuestForm] = useState({ full_name: '', phone: '', email: '', document_id: '' })
  const [newBookingForm, setNewBookingForm] = useState({ guest_id: '', room_id: '', check_in: '', nights: 1 })

  // Extras en vivo
  const [extraAmenityName, setExtraAmenityName] = useState('')
  const [extraAmenityPrice, setExtraAmenityPrice] = useState<number>(50)

  // Formulario Administrador de Unidades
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
      { inventory_item_id: '', item: 'Jabón corporal', qty: 2 },
      { inventory_item_id: '', item: 'Papel higiénico', qty: 1 }
    ] as RoomAmenity[]
  })

  // Filtro de categoría para amenidades de habitaciones en admin
  const [amenityCategoryFilter, setAmenityCategoryFilter] = useState<string>('all')

  const [searchQuery, setSearchQuery] = useState('')
  const [bookingFilterStatus, setBookingFilterStatus] = useState<string>('all')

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
      showToast('No se pudieron recuperar los registros.', 'error')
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

  // Mapa de stock global por ID de insumo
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
    try {
      const { data: orders } = await supabase
        .from('orders')
        .select('id, order_type, status, total_amount, created_at')
        .eq('booking_id', booking.id)
      setGuestOrders((orders as GuestOrder[]) || [])

      const { data: acts } = await supabase
        .from('activity_reservations')
        .select('id, reservation_date, status, activities(title)')
        .eq('booking_id', booking.id)
      setGuestActivities((acts as unknown as GuestActivity[]) || [])
    } catch (err) {
      console.error('Error cargando tracking:', err)
    } finally {
      setLoadingTracking(false)
    }
  }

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
    if (diff <= 0) return '⏰ Tiempo cumplido'
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(hours / 24)
    if (days > 0) return `Faltan ${days} días`
    return `Faltan aprox. ${hours} horas`
  }

  const handleQuickAssign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !quickModalRoom) return
    setActionLoading(true)

    try {
      let targetGuestId = selectedExistingGuestId

      if (assignMode === 'new' || !targetGuestId) {
        if (!qGuestName.trim() || !qGuestPhone.trim()) throw new Error('Ingrese el nombre y teléfono del huésped.')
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

        if (gErr || !newGuest) throw gErr || new Error('No se pudo crear huésped.')
        targetGuestId = newGuest.id
      }

      const pin = Math.floor(1000 + Math.random() * 9000).toString()
      const today = new Date()
      const checkInStr = today.toISOString().split('T')[0]
      
      const outDate = new Date(today.getTime() + nightsCount * 86400000)
      const checkOutStr = outDate.toISOString().split('T')[0]

      const nightlyRate = getCalculatedRoomPrice(quickModalRoom, applySeasonalRate)
      const totalAmount = nightlyRate * nightsCount

      const { error: bErr } = await supabase
        .from('bookings')
        .insert({
          tenant_id: user.tenant_id,
          guest_id: targetGuestId,
          room_id: quickModalRoom.id,
          check_in: checkInStr,
          check_out: checkOutStr,
          status: 'checked_in',
          total_amount: totalAmount,
          room_pin: pin,
          is_pin_configured: true
        })

      if (bErr) throw bErr

      const { error: rErr } = await supabase
        .from('rooms')
        .update({ status: 'occupied' })
        .eq('id', quickModalRoom.id)

      if (rErr) throw rErr

      showToast(`¡Check-in express exitoso! PIN: ${pin} | Total: Q ${totalAmount.toFixed(2)}`)
      setQuickModalRoom(null)
      setQGuestName('')
      setQGuestPhone('')
      setQGuestEmail('')
      setQGuestDoc('')
      setSelectedExistingGuestId('')
      setNightsCount(1)
      await fetchFrontDeskData(user.tenant_id)

    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error en asignación express', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCreateNewGuest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !newGuestForm.full_name.trim()) return
    setActionLoading(true)
    try {
      const { error } = await supabase.from('guests').insert({
        tenant_id: user.tenant_id,
        full_name: newGuestForm.full_name.trim(),
        phone: newGuestForm.phone.trim() || 'N/A',
        email: newGuestForm.email.trim() || null,
        document_id: newGuestForm.document_id.trim() || null
      })
      if (error) throw error
      showToast('¡Huésped registrado con éxito!')
      setNewGuestForm({ full_name: '', phone: '', email: '', document_id: '' })
      setNewGuestModalOpen(false)
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error al registrar huésped', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCreateFullBooking = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !newBookingForm.guest_id || !newBookingForm.room_id || !newBookingForm.check_in) return
    setActionLoading(true)

    try {
      const targetRoom = rooms.find(r => r.id === newBookingForm.room_id)
      const nightly = targetRoom ? getCalculatedRoomPrice(targetRoom, true) : 150
      const total = nightly * newBookingForm.nights

      const today = new Date(newBookingForm.check_in)
      const outDate = new Date(today.getTime() + newBookingForm.nights * 86400000)

      const pin = Math.floor(1000 + Math.random() * 9000).toString()

      const { error } = await supabase.from('bookings').insert({
        tenant_id: user.tenant_id,
        guest_id: newBookingForm.guest_id,
        room_id: newBookingForm.room_id,
        check_in: newBookingForm.check_in,
        check_out: outDate.toISOString().split('T')[0],
        status: 'confirmed',
        total_amount: total,
        room_pin: pin,
        is_pin_configured: true
      })

      if (error) throw error

      showToast('¡Reserva creada con éxito!')
      setNewBookingForm({ guest_id: '', room_id: '', check_in: '', nights: 1 })
      setNewBookingModalOpen(false)
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error al crear reserva', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleAddExtraCharge = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!trackedBooking || !user) return
    if (!extraAmenityName.trim()) {
      showToast('Escriba el nombre del extra o amenidad.', 'error')
      return
    }

    setActionLoading(true)
    try {
      const newTotal = Number(trackedBooking.total_amount) + Number(extraAmenityPrice)

      const { error: updateErr } = await supabase
        .from('bookings')
        .update({ total_amount: newTotal })
        .eq('id', trackedBooking.id)

      if (updateErr) throw updateErr

      await supabase.from('orders').insert({
        tenant_id: user.tenant_id,
        booking_id: trackedBooking.id,
        order_type: 'room_amenity_extra',
        status: 'delivered',
        total_amount: extraAmenityPrice
      })

      showToast(`¡Cargo extra de Q ${extraAmenityPrice} añadido a la cuenta!`)
      setExtraAmenityName('')
      setExtraAmenityPrice(50)
      
      const updatedBooking = { ...trackedBooking, total_amount: newTotal }
      setTrackedBooking(updatedBooking)
      await loadGuestTracking(updatedBooking)
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error al registrar cargo extra', 'error')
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

      await fetchFrontDeskData(user.tenant_id)
      setSuccessModalOpen(true)
    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error al registrar unidad', 'error')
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
        { inventory_item_id: '', item: 'Jabón corporal', qty: 2 },
        { inventory_item_id: '', item: 'Papel higiénico', qty: 1 }
      ]
    })
  }

  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      const matchStatus = bookingFilterStatus === 'all' || b.status === bookingFilterStatus
      const guestName = b.guests?.full_name?.toLowerCase() || ''
      const roomNum = b.rooms?.room_number?.toLowerCase() || ''
      const matchQuery = guestName.includes(searchQuery.toLowerCase()) || roomNum.includes(searchQuery.toLowerCase())
      return matchStatus && matchQuery
    })
  }, [bookings, bookingFilterStatus, searchQuery])

  const filteredGuests = useMemo(() => {
    if (!searchQuery.trim()) return guests
    return guests.filter(g => g.full_name.toLowerCase().includes(searchQuery.toLowerCase()) || g.phone.includes(searchQuery))
  }, [guests, searchQuery])

  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin'

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-100 text-slate-800'}`}>
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold animate-pulse">Cargando Recepción Pro...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 p-4 sm:p-8 relative ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      <div className={`absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[140px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-indigo-900/10' : 'bg-indigo-300/20'}`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[160px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-emerald-900/10' : 'bg-emerald-300/15'}`} />

      {/* MODAL ÉXITO UNIDAD */}
      {successModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn" onClick={(e) => { if (e.target === e.currentTarget) { setSuccessModalOpen(false); resetRoomForm(); setActiveTab('rooms'); }}} >
          <div className={`max-w-md w-full p-8 rounded-3xl border shadow-2xl text-center space-y-6 ${darkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-3xl">✨</div>
            <div>
              <h3 className="text-xl font-black">¡Unidad Registrada con Éxito!</h3>
              <p className="text-xs text-slate-400 mt-1">La unidad ya está disponible en el mapa del hotel.</p>
            </div>
            <div className="p-4 rounded-2xl bg-black/20 border border-white/5 text-xs font-semibold">¿Quieres registrar otra unidad?</div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => { setSuccessModalOpen(false); resetRoomForm(); }} className="py-3 rounded-xl font-bold text-xs text-white bg-emerald-600 hover:bg-emerald-500 shadow-lg transition">Sí, registrar otra ➕</button>
              <button onClick={() => { setSuccessModalOpen(false); resetRoomForm(); setActiveTab('rooms'); }} className={`py-3 rounded-xl font-bold text-xs border transition ${darkMode ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>No, ir a Unidades 🏨</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUEVA RESERVA GLOBAL */}
      {newBookingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn" onClick={(e) => { if (e.target === e.currentTarget) setNewBookingModalOpen(false); }}>
          <div className={`max-w-md w-full p-6 rounded-3xl border shadow-2xl ${darkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">📅 Asignar Nueva Reserva</h3>
              <button onClick={() => setNewBookingModalOpen(false)} className="text-slate-400 hover:text-white font-bold">✕</button>
            </div>
            <form onSubmit={handleCreateFullBooking} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1">Huésped *</label>
                <select required value={newBookingForm.guest_id} onChange={e => setNewBookingForm({...newBookingForm, guest_id: e.target.value})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}>
                  <option value="">-- Seleccione huésped --</option>
                  {guests.map(g => <option key={g.id} value={g.id}>{g.full_name} ({g.phone})</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Unidad Disponible *</label>
                <select required value={newBookingForm.room_id} onChange={e => setNewBookingForm({...newBookingForm, room_id: e.target.value})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}>
                  <option value="">-- Seleccione unidad --</option>
                  {rooms.filter(r => r.status === 'available').map(r => <option key={r.id} value={r.id}>Unidad #{r.room_number} ({r.room_type})</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Fecha de Check-In *</label>
                <input type="date" required value={newBookingForm.check_in} onChange={e => setNewBookingForm({...newBookingForm, check_in: e.target.value})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
              </div>
              <div>
                <label className="block font-bold mb-1">Número de Noches</label>
                <input type="number" min="1" required onWheel={e => e.currentTarget.blur()} value={newBookingForm.nights} onChange={e => setNewBookingForm({...newBookingForm, nights: parseInt(e.target.value) || 1})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
              </div>
              <button type="submit" disabled={actionLoading} className="w-full py-3 rounded-xl font-black text-xs text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg transition">Guardar Reserva 📅</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NUEVO HUÉSPED GLOBAL */}
      {newGuestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn" onClick={(e) => { if (e.target === e.currentTarget) setNewGuestModalOpen(false); }}>
          <div className={`max-w-md w-full p-6 rounded-3xl border shadow-2xl ${darkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">👥 Registrar Nuevo Huésped</h3>
              <button onClick={() => setNewGuestModalOpen(false)} className="text-slate-400 hover:text-white font-bold">✕</button>
            </div>
            <form onSubmit={handleCreateNewGuest} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1">Nombre Completo *</label>
                <input type="text" required value={newGuestForm.full_name} onChange={e => setNewGuestForm({...newGuestForm, full_name: e.target.value})} placeholder="Ej. Carlos Mendoza" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
              </div>
              <div>
                <label className="block font-bold mb-1">Teléfono *</label>
                <input type="text" required value={newGuestForm.phone} onChange={e => setNewGuestForm({...newGuestForm, phone: e.target.value})} placeholder="+502 ..." className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
              </div>
              <div>
                <label className="block font-bold mb-1">Correo Electrónico</label>
                <input type="email" value={newGuestForm.email} onChange={e => setNewGuestForm({...newGuestForm, email: e.target.value})} placeholder="correo@ejemplo.com" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
              </div>
              <div>
                <label className="block font-bold mb-1">Documento ID / DPI / Pasaporte</label>
                <input type="text" value={newGuestForm.document_id} onChange={e => setNewGuestForm({...newGuestForm, document_id: e.target.value})} placeholder="Número de documento" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
              </div>
              <button type="submit" disabled={actionLoading} className="w-full py-3 rounded-xl font-black text-xs text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg transition">Guardar Huésped 👥</button>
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

        {/* TABS */}
        <div className={`flex flex-wrap gap-2 p-1.5 rounded-2xl border ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-slate-200/60 border-slate-200'}`}>
          <button onClick={() => setActiveTab('rooms')} className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'rooms' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-400 hover:text-white'}`}>
            🏨 Unidades (Mapa & Tracking)
          </button>
          <button onClick={() => setActiveTab('bookings')} className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'bookings' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-400 hover:text-white'}`}>
            📅 Reservas & Check-In/Out
          </button>
          <button onClick={() => setActiveTab('guests')} className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'guests' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-400 hover:text-white'}`}>
            👥 Huéspedes
          </button>
          {isAdmin && (
            <button onClick={() => setActiveTab('admin-rooms')} className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'admin-rooms' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/25' : 'text-emerald-400 hover:bg-emerald-500/10'}`}>
              ⚙️ Registrar Unidad & Tarifas (Admin)
            </button>
          )}
        </div>

        {/* TAB 1: UNIDADES (MAPA) */}
        {activeTab === 'rooms' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <h2 className="text-xl font-extrabold tracking-wide">Estado Físico del Hotel (Click para Asignar / Trackear)</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {rooms.map((room) => {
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
                              {room.is_event_saloon ? '🎉 Salón de Eventos' : '🛏️ Habitación'}
                            </span>
                            <h3 className="text-xl font-black">Unidad #{room.room_number}</h3>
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
                            <p className="text-[10px] text-emerald-400 font-bold mt-1">👉 Click para ver consumo en vivo</p>
                          </div>
                        ) : (
                          <div className="mt-3 text-xs text-slate-400 space-y-1">
                            <p>Tipo: <strong className="text-white">{room.room_type}</strong></p>
                            <p>Tarifa Base: <strong className="text-emerald-400">Q {getCalculatedRoomPrice(room, false).toFixed(2)}</strong></p>
                            {room.seasonal_offer_name ? (
                              <p className="text-amber-400 text-[10px] font-bold">🔥 Oferta ({room.seasonal_offer_name}): Q {getCalculatedRoomPrice(room, true).toFixed(2)}</p>
                            ) : null}
                            {room.status === 'available' && (
                              <p className="text-[10px] text-indigo-400 font-bold pt-1">⚡ Click para Asignación Express</p>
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

            {/* TRACKING & EXTRA CHARGES */}
            <div>
              <div className={`p-6 rounded-3xl border shadow-xl sticky top-6 ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
                <h3 className="text-lg font-bold mb-3">📡 Tracking & Cargos en Vivo</h3>
                
                {trackedBooking ? (
                  <div className="space-y-4 text-xs">
                    <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
                      <p className="font-bold text-sm text-indigo-400">{trackedBooking.guests?.full_name}</p>
                      <p className="text-slate-400 mt-0.5">Habitación: #{trackedBooking.rooms?.room_number}</p>
                      <p className="text-slate-400">PIN Cerradura: <span className="font-mono text-white font-bold">{trackedBooking.room_pin || 'N/A'}</span></p>
                      <p className="text-emerald-400 font-extrabold mt-1">Cuenta Acumulada: Q {trackedBooking.total_amount.toFixed(2)}</p>
                    </div>

                    <form onSubmit={handleAddExtraCharge} className={`p-3 rounded-2xl border space-y-2.5 ${darkMode ? 'bg-black/20 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                      <h4 className="font-bold text-amber-400">➕ Añadir Cargo Extra / Amenidad</h4>
                      <input 
                        type="text" 
                        required
                        value={extraAmenityName}
                        onChange={e => setExtraAmenityName(e.target.value)}
                        placeholder="Ej. Botella de vino / Toallas extra"
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200'}`}
                      />
                      <div className="flex gap-2">
                        <input 
                          type="number" 
                          step="0.01" 
                          min="0"
                          required
                          onWheel={e => e.currentTarget.blur()}
                          value={extraAmenityPrice}
                          onChange={e => setExtraAmenityPrice(parseFloat(e.target.value) || 0)}
                          placeholder="Precio (Q)"
                          className={`w-24 px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200'}`}
                        />
                        <button type="submit" disabled={actionLoading} className="flex-1 py-2 rounded-xl font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition">
                          Cargar a Cuenta
                        </button>
                      </div>
                    </form>

                    {loadingTracking ? (
                      <p className="text-center py-2 text-slate-400">Sincronizando...</p>
                    ) : (
                      <div className="space-y-2">
                        <div className={`p-2.5 rounded-xl border ${darkMode ? 'bg-black/20 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                          <h5 className="font-bold mb-1 text-amber-300">🍔 Comandas ({guestOrders.length})</h5>
                          {guestOrders.length === 0 ? <p className="text-slate-500 text-[10px]">Sin pedidos.</p> : (
                            <ul className="space-y-1">
                              {guestOrders.map(ord => (
                                <li key={ord.id} className="flex justify-between text-[10px]">
                                  <span>{ord.order_type} ({ord.status})</span>
                                  <span className="font-bold text-emerald-400">Q {ord.total_amount}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}

                    <button onClick={() => setTrackedBooking(null)} className="w-full py-2 rounded-xl border border-white/10 text-slate-400 hover:text-white">
                      Cerrar Panel
                    </button>
                  </div>
                ) : (
                  <p className="text-slate-400 text-xs py-8 text-center border border-dashed border-white/10 rounded-2xl">
                    Haz clic en cualquier <strong>habitación ocupada</strong> para rastrear consumos en vivo y agregar cargos extra.
                  </p>
                )}
              </div>
            </div>

          </div>
        )}

        {/* MODAL ASIGNACIÓN EXPRESS CON CAMPOS COMPLETOS DE NUEVO HUÉSPED */}
        {quickModalRoom && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn" onClick={(e) => { if (e.target === e.currentTarget) setQuickModalRoom(null); }} >
            <div className={`max-w-md w-full p-6 rounded-3xl border shadow-2xl ${darkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold">⚡ Asignación Express (Unidad #{quickModalRoom.room_number})</h3>
                <button onClick={() => setQuickModalRoom(null)} className="text-slate-400 hover:text-white font-bold">✕</button>
              </div>

              <form onSubmit={handleQuickAssign} className="space-y-4 text-xs">
                
                <div className="flex gap-2 p-1 rounded-xl bg-black/20 border border-white/5">
                  <button type="button" onClick={() => setAssignMode('existing')} className={`flex-1 py-2 rounded-lg font-bold transition ${assignMode === 'existing' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>Huésped Existente</button>
                  <button type="button" onClick={() => setAssignMode('new')} className={`flex-1 py-2 rounded-lg font-bold transition ${assignMode === 'new' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>Nuevo Huésped</button>
                </div>

                {assignMode === 'existing' ? (
                  <div>
                    <label className="block font-bold mb-1">Seleccionar Huésped Registrado *</label>
                    <select required value={selectedExistingGuestId} onChange={e => setSelectedExistingGuestId(e.target.value)} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}>
                      <option value="">-- Seleccione del directorio --</option>
                      {guests.map(g => <option key={g.id} value={g.id}>{g.full_name} ({g.phone})</option>)}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block font-bold mb-1">Nombre Completo *</label>
                      <input type="text" required value={qGuestName} onChange={e => setQGuestName(e.target.value)} placeholder="Ej. Carlos Mendoza" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Teléfono *</label>
                      <input type="text" required value={qGuestPhone} onChange={e => setQGuestPhone(e.target.value)} placeholder="+502 ..." className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Correo Electrónico</label>
                      <input type="email" value={qGuestEmail} onChange={e => setQGuestEmail(e.target.value)} placeholder="correo@ejemplo.com" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Documento ID / DPI / Pasaporte</label>
                      <input type="text" value={qGuestDoc} onChange={e => setQGuestDoc(e.target.value)} placeholder="Número de documento" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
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

                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 space-y-0.5">
                  <p>Tarifa aplicada: Q {getCalculatedRoomPrice(quickModalRoom, applySeasonalRate).toFixed(2)}</p>
                  <p className="font-extrabold text-sm">Total Estimado: Q {(getCalculatedRoomPrice(quickModalRoom, applySeasonalRate) * nightsCount).toFixed(2)}</p>
                </div>

                <button type="submit" disabled={actionLoading} className="w-full py-3.5 rounded-xl font-black text-xs text-white bg-gradient-to-r from-indigo-600 to-emerald-500 shadow-lg transition">
                  {actionLoading ? 'Procesando...' : 'Confirmar Check-In Inmediato 🛎️'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 2: BOOKINGS */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <h2 className="text-xl font-extrabold tracking-wide">Gestión General de Reservas</h2>
              <div className="flex gap-2 w-full sm:w-auto">
                <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Buscar reserva..." className={`px-4 py-2.5 rounded-xl text-xs border w-full sm:w-52 ${darkMode ? 'bg-white/[0.03] border-white/10 text-white' : 'bg-white border-slate-200'}`} />
                <select value={bookingFilterStatus} onChange={e => setBookingFilterStatus(e.target.value)} className={`px-3 py-2.5 rounded-xl text-xs border ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200'}`}>
                  <option value="all">Todos</option>
                  <option value="confirmed">Confirmadas</option>
                  <option value="checked_in">Check-In</option>
                </select>
                <button onClick={() => setNewBookingModalOpen(true)} className="px-4 py-2.5 rounded-xl font-bold text-xs bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg transition shrink-0">
                  ➕ Asignar Reserva
                </button>
              </div>
            </div>

            <div className={`rounded-3xl overflow-hidden border shadow-xl ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200'}`}>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className={`border-b uppercase font-extrabold ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600'}`}>
                    <th className="p-4">Huésped</th>
                    <th className="p-4">Unidad</th>
                    <th className="p-4">Fechas</th>
                    <th className="p-4">PIN</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Estado</th>
                    <th className="p-4 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-medium">
                  {filteredBookings.length === 0 ? (
                    <tr><td colSpan={7} className="p-8 text-center text-slate-500">No se encontraron reservas.</td></tr>
                  ) : filteredBookings.map(b => (
                    <tr key={b.id} className={darkMode ? 'hover:bg-white/[0.01]' : 'hover:bg-slate-50'}>
                      <td className="p-4 font-bold">{b.guests?.full_name}</td>
                      <td className="p-4 text-indigo-400 font-bold">Unidad #{b.rooms?.room_number}</td>
                      <td className="p-4">{new Date(b.check_in).toLocaleDateString()} ➔ {new Date(b.check_out).toLocaleDateString()}</td>
                      <td className="p-4 font-mono font-bold text-amber-400">{b.room_pin || '---'}</td>
                      <td className="p-4 text-emerald-400 font-bold">Q {b.total_amount.toFixed(2)}</td>
                      <td className="p-4"><span className="px-2.5 py-1 rounded-full uppercase font-extrabold bg-indigo-500/10 text-indigo-400">{b.status}</span></td>
                      <td className="p-4 text-center">
                        {b.status === 'confirmed' && (
                          <button onClick={async () => {
                            await supabase.from('bookings').update({ status: 'checked_in' }).eq('id', b.id)
                            await supabase.from('rooms').update({ status: 'occupied' }).eq('id', b.room_id)
                            showToast('Check-in realizado')
                            if(user) fetchFrontDeskData(user.tenant_id)
                          }} className="px-3 py-1 rounded bg-emerald-500 text-slate-950 font-bold">Check-In</button>
                        )}
                        {b.status === 'checked_in' && (
                          <button onClick={async () => {
                            await supabase.from('bookings').update({ status: 'checked_out' }).eq('id', b.id)
                            await supabase.from('rooms').update({ status: 'cleaning' }).eq('id', b.room_id)
                            showToast('Check-out realizado')
                            if(user) fetchFrontDeskData(user.tenant_id)
                          }} className="px-3 py-1 rounded bg-indigo-600 text-white font-bold">Check-Out</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: GUESTS */}
        {activeTab === 'guests' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-extrabold tracking-wide">Directorio de Huéspedes</h2>
              <div className="flex gap-2">
                <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Buscar huésped..." className={`px-4 py-2.5 rounded-xl text-xs border w-64 ${darkMode ? 'bg-white/[0.03] border-white/10 text-white' : 'bg-white border-slate-200'}`} />
                <button onClick={() => setNewGuestModalOpen(true)} className="px-4 py-2.5 rounded-xl font-bold text-xs bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg transition shrink-0">
                  ➕ Registrar Huésped
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {filteredGuests.map(g => (
                <div key={g.id} className={`p-5 rounded-3xl border ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200 shadow-sm'}`}>
                  <h4 className="font-bold text-base">{g.full_name}</h4>
                  <p className="text-xs text-slate-400 mt-2">📞 {g.phone}</p>
                  <p className="text-xs text-slate-400">✉️ {g.email || 'Sin correo'}</p>
                  {g.document_id && <p className="text-[10px] text-indigo-400 mt-2 font-mono">DOC: {g.document_id}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: ADMIN ROOMS CON FILTRO DE CATEGORÍAS EN SUMINISTROS */}
        {activeTab === 'admin-rooms' && isAdmin && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className={`p-8 rounded-3xl border shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
              <h2 className="text-xl font-black mb-1">⚙️ Registrar Nueva Unidad o Salón</h2>
              <p className="text-xs text-slate-400 mb-6">Configuración completa vinculada al inventario real del almacén.</p>

              <form onSubmit={handleSaveRoomForm} className="space-y-6 text-xs">
                
                <div className="space-y-4">
                  <h3 className="font-extrabold text-indigo-400 uppercase tracking-widest text-[11px]">1. Información General</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-bold mb-1">Número / Identificador *</label>
                      <input type="text" required value={roomForm.room_number} onChange={e => setRoomForm({...roomForm, room_number: e.target.value})} placeholder="Ej. 202" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Tipo de Unidad</label>
                      <input type="text" value={roomForm.room_type} onChange={e => setRoomForm({...roomForm, room_type: e.target.value})} placeholder="Suite, Doble..." className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Capacidad (Personas)</label>
                      <input type="number" min="1" onWheel={e => e.currentTarget.blur()} value={roomForm.capacity} onChange={e => setRoomForm({...roomForm, capacity: parseInt(e.target.value) || 1})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Descripción Comercial</label>
                    <textarea value={roomForm.description} onChange={e => setRoomForm({...roomForm, description: e.target.value})} placeholder="Vista al jardín..." className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} rows={2} />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <input type="checkbox" id="isSaloon" checked={roomForm.is_event_saloon} onChange={e => setRoomForm({...roomForm, is_event_saloon: e.target.checked})} className="w-4 h-4 text-indigo-600 rounded" />
                    <label htmlFor="isSaloon" className="font-bold select-none cursor-pointer">¿Es un Salón de Eventos?</label>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-white/10">
                  <h3 className="font-extrabold text-emerald-400 uppercase tracking-widest text-[11px]">2. Tarifas y Ofertas de Temporada</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold mb-1">Precio Base por Noche (Q) *</label>
                      <input type="number" step="0.01" min="0" required onWheel={e => e.currentTarget.blur()} value={roomForm.base_price} onChange={e => setRoomForm({...roomForm, base_price: parseFloat(e.target.value) || 0})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Descuento Estándar (%)</label>
                      <input type="number" min="0" max="100" onWheel={e => e.currentTarget.blur()} value={roomForm.discount_percentage} onChange={e => setRoomForm({...roomForm, discount_percentage: parseFloat(e.target.value) || 0})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-black/20 border border-white/5">
                    <div>
                      <label className="block font-bold mb-1">Nombre de Oferta</label>
                      <input type="text" value={roomForm.seasonal_offer_name} onChange={e => setRoomForm({...roomForm, seasonal_offer_name: e.target.value})} placeholder="Ej. Verano 2026" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Tipo de Oferta</label>
                      <select value={roomForm.seasonal_offer_type} onChange={e => setRoomForm({...roomForm, seasonal_offer_type: e.target.value as 'fixed' | 'percentage'})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}>
                        <option value="percentage">Porcentaje Descuento (%)</option>
                        <option value="fixed">Precio Fijo Especial (Q)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Valor de Oferta</label>
                      <input type="number" step="0.01" min="0" onWheel={e => e.currentTarget.blur()} value={roomForm.seasonal_offer_value} onChange={e => setRoomForm({...roomForm, seasonal_offer_value: parseFloat(e.target.value) || 0})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-white/10">
                  <h3 className="font-extrabold text-amber-400 uppercase tracking-widest text-[11px]">3. Horarios Estándar</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold mb-1">Hora de Check-In</label>
                      <input type="time" value={roomForm.check_in_time} onChange={e => setRoomForm({...roomForm, check_in_time: e.target.value})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Hora de Check-Out</label>
                      <input type="time" value={roomForm.check_out_time} onChange={e => setRoomForm({...roomForm, check_out_time: e.target.value})} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`} />
                    </div>
                  </div>
                </div>

                {/* SUMINISTROS VINCULADOS AL INVENTARIO CON FILTRO DE CATEGORÍAS */}
                <div className="space-y-3 pt-4 border-t border-white/10">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    <h3 className="font-extrabold text-purple-400 uppercase tracking-widest text-[11px]">4. Suministros Vinculados al Inventario</h3>
                    
                    {/* Filtro por categorías prioritarias */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400 font-bold">Filtrar categoría:</span>
                      <select 
                        value={amenityCategoryFilter} 
                        onChange={e => setAmenityCategoryFilter(e.target.value)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                      >
                        <option value="all">Todas</option>
                        <option value="housekeeping">Ama de Llaves</option>
                        <option value="maintenance">Mantenimiento</option>
                        <option value="general">General</option>
                      </select>
                    </div>
                  </div>
                  
                  {roomForm.amenities.map((am, idx) => {
                    // Filtrar inventario según la categoría seleccionada o mostrar todos
                    const filteredCatalog = inventoryCatalog.filter(inv => {
                      if (amenityCategoryFilter === 'all') return true
                      return inv.category.toLowerCase().includes(amenityCategoryFilter.toLowerCase())
                    })

                    return (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <div className="sm:col-span-7">
                          <select 
                            value={am.inventory_item_id || ''}
                            onChange={e => {
                              const selectedId = e.target.value
                              const foundItem = inventoryCatalog.find(i => i.id === selectedId)
                              const updated = [...roomForm.amenities]
                              updated[idx].inventory_item_id = selectedId
                              if (foundItem) updated[idx].item = foundItem.name
                              setRoomForm({...roomForm, amenities: updated})
                            }}
                            className={`w-full px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                          >
                            <option value="">-- Seleccionar producto de inventario --</option>
                            {filteredCatalog.map(inv => {
                              const stockQty = itemStockMap[inv.id] || 0
                              const isScarce = stockQty <= inv.min_stock_alert
                              return (
                                <option key={inv.id} value={inv.id}>
                                  {inv.name} ({inv.unit}) {isScarce ? '⚠️ [ESCASO]' : `[Stock: ${stockQty}]`}
                                </option>
                              )
                            })}
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <input 
                            type="number" 
                            min="1"
                            onWheel={e => e.currentTarget.blur()}
                            value={am.qty}
                            onChange={e => {
                              const updated = [...roomForm.amenities]
                              updated[idx].qty = parseInt(e.target.value) || 1
                              setRoomForm({...roomForm, amenities: updated})
                            }}
                            placeholder="Cantidad"
                            className={`w-full px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                          />
                        </div>
                        <div className="sm:col-span-2 text-right">
                          <button type="button" onClick={() => setRoomForm({...roomForm, amenities: roomForm.amenities.filter((_, i) => i !== idx)})} className="text-rose-400 px-3 py-1 font-bold">✕ Quitar</button>
                        </div>
                      </div>
                    )
                  })}

                  <button type="button" onClick={() => setRoomForm({...roomForm, amenities: [...roomForm.amenities, { inventory_item_id: '', item: '', qty: 1 }]})} className="px-3 py-2 rounded-xl text-xs font-bold bg-white/5 border border-white/10 hover:bg-white/10">
                    + Vincular otro insumo
                  </button>
                </div>

                <button type="submit" disabled={actionLoading} className="w-full py-4 mt-4 rounded-xl font-black text-xs text-white bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 shadow-xl shadow-emerald-500/20 transition">
                  {actionLoading ? 'Registrando...' : 'Guardar Unidad Habitacional 💾'}
                </button>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
