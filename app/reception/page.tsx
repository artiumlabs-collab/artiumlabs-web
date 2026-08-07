'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'

// Inicialización del cliente de Supabase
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
  role: string
  tenant_id: string
}

interface RoomRate {
  season_name: string
  price_per_night: number
}

interface Room {
  id: string
  room_number: string
  room_type: string
  status: 'available' | 'occupied' | 'cleaning' | 'maintenance'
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

export default function ReceptionDashboard() {
  const [user, setUser] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [darkMode, setDarkMode] = useState(true)
  const [activeTab, setActiveTab] = useState<'rooms' | 'bookings' | 'guests' | 'new-booking'>('rooms')
  
  // Feedback visual (Toasts)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  // Datos del backend
  const [rooms, setRooms] = useState<Room[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [guests, setGuests] = useState<Guest[]>([])

  // Filtros de búsqueda locales
  const [searchQuery, setSearchQuery] = useState('')
  const [bookingFilterStatus, setBookingFilterStatus] = useState<string>('all')

  // Estado para la edición de huéspedes
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null)

  // ==========================================
  // ESTADOS DEL ASISTENTE DE NUEVA RESERVA (WIZARD)
  // ==========================================
  const [isNewGuest, setIsNewGuest] = useState(false)
  const [selectedGuestId, setSelectedGuestId] = useState('')
  
  // Formulario Huésped Nuevo
  const [wizardGuestName, setWizardGuestName] = useState('')
  const [wizardGuestDoc, setWizardGuestDoc] = useState('')
  const [wizardGuestPhone, setWizardGuestPhone] = useState('')
  const [wizardGuestEmail, setWizardGuestEmail] = useState('')

  // Formulario Reserva
  const [wizardRoomId, setWizardRoomId] = useState('')
  const [wizardCheckIn, setWizardCheckIn] = useState('')
  const [wizardCheckOut, setWizardCheckOut] = useState('')
  const [wizardTotalAmount, setWizardTotalAmount] = useState('')
  const [wizardRoomPin, setWizardRoomPin] = useState('')
  const [wizardAutoCheckIn, setWizardAutoCheckIn] = useState(false)

  const router = useRouter()

  // Helper para mostrar notificaciones
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  // ==========================================
  // CARGA DE DATOS MULTITENANT
  // ==========================================
  const fetchFrontDeskData = useCallback(async (tenantId: string) => {
    try {
      // 1. Cargar Habitaciones con sus tarifas asociadas
      const { data: roomsData } = await supabase
        .from('rooms')
        .select('*, room_rates(season_name, price_per_night)')
        .eq('tenant_id', tenantId)
        .order('room_number', { ascending: true })
      setRooms((roomsData as Room[]) || [])

      // 2. Cargar Reservas con relaciones
      const { data: bookingsData } = await supabase
        .from('bookings')
        .select(`
          id,
          guest_id,
          room_id,
          check_in,
          check_out,
          status,
          total_amount,
          room_pin,
          is_pin_configured,
          guests (id, full_name, document_id, phone, email),
          rooms (id, room_number, room_type, status)
        `)
        .eq('tenant_id', tenantId)
        .order('check_in', { ascending: false })
      setBookings((bookingsData as unknown as Booking[]) || [])

      // 3. Cargar Directorio de Huéspedes
      const { data: guestsData } = await supabase
        .from('guests')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('full_name', { ascending: true })
      setGuests((guestsData as Guest[]) || [])

    } catch (err) {
      console.error('Error al sincronizar datos:', err)
      showToast('No se pudieron recuperar los registros del hotel.', 'error')
    }
  }, [])

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }

      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single()

      if (!userData) {
        router.push('/login')
        return
      }

      setUser(userData as UserData)
      await fetchFrontDeskData(userData.tenant_id)
      setLoading(false)
    }

    init()
  }, [router, fetchFrontDeskData])

  // Helpers para normalizar tarifas que vienen como objetos o arrays
  const getRoomPrice = (room: Room): number => {
    if (!room.room_rates) return 0
    if (Array.isArray(room.room_rates)) {
      return room.room_rates[0]?.price_per_night || 0
    }
    return room.room_rates.price_per_night || 0
  }

  const getRoomSeason = (room: Room): string => {
    if (!room.room_rates) return 'Estándar'
    if (Array.isArray(room.room_rates)) {
      return room.room_rates[0]?.season_name || 'Estándar'
    }
    return room.room_rates.season_name || 'Estándar'
  }

  // Helper para extraer la reserva activa de una habitación ocupada
  const getActiveRoomBooking = (roomId: string) => {
    return bookings.find(
      b => b.room_id === roomId && (b.status === 'checked_in' || b.status === 'confirmed')
    )
  }

  // ==========================================
  // OPERACIONES: GESTIÓN DE ESTADOS DE HABITACIÓN
  // ==========================================
  const handleUpdateRoomStatus = async (roomId: string, newStatus: 'available' | 'occupied' | 'cleaning' | 'maintenance') => {
    if (!user) return
    setActionLoading(true)
    try {
      const { error } = await supabase
        .from('rooms')
        .update({ status: newStatus })
        .eq('id', roomId)
        .eq('tenant_id', user.tenant_id)

      if (error) throw error

      showToast(`Habitación actualizada a estado: ${newStatus}`)
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error al cambiar estado de habitación', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // ==========================================
  // OPERACIONES: FLUJO OPERATIVO DE RESERVAS
  // ==========================================
  
  // Realizar Check-In físico
  const handleCheckIn = async (booking: Booking) => {
    if (!user) return
    setActionLoading(true)
    
    const finalPin = booking.room_pin || Math.floor(1000 + Math.random() * 9000).toString()

    try {
      const { error: bookingError } = await supabase
        .from('bookings')
        .update({ 
          status: 'checked_in',
          room_pin: finalPin,
          is_pin_configured: true
        })
        .eq('id', booking.id)
        .eq('tenant_id', user.tenant_id)

      if (bookingError) throw bookingError

      const { error: roomError } = await supabase
        .from('rooms')
        .update({ status: 'occupied' })
        .eq('id', booking.room_id)
        .eq('tenant_id', user.tenant_id)

      if (roomError) throw roomError

      showToast(`Check-In exitoso. PIN asignado: ${finalPin}`)
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error durante el Check-In.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // Realizar Check-Out físico
  const handleCheckOut = async (booking: Booking) => {
    if (!user) return
    setActionLoading(true)
    try {
      const { error: bookingError } = await supabase
        .from('bookings')
        .update({ status: 'checked_out' })
        .eq('id', booking.id)
        .eq('tenant_id', user.tenant_id)

      if (bookingError) throw bookingError

      const { error: roomError } = await supabase
        .from('rooms')
        .update({ status: 'cleaning' })
        .eq('id', booking.room_id)
        .eq('tenant_id', user.tenant_id)

      if (roomError) throw roomError

      showToast('Check-Out procesado. Habitación enviada a limpieza.')
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error durante el Check-Out.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // Cancelar Reserva
  const handleCancelBooking = async (booking: Booking) => {
    if (!user) return
    setActionLoading(true)
    try {
      const { error: bookingError } = await supabase
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', booking.id)
        .eq('tenant_id', user.tenant_id)

      if (bookingError) throw bookingError

      if (booking.rooms?.status === 'occupied') {
        const { error: roomError } = await supabase
          .from('rooms')
          .update({ status: 'available' })
          .eq('id', booking.room_id)
          .eq('tenant_id', user.tenant_id)

        if (roomError) throw roomError
      }

      showToast('Reserva cancelada correctamente.')
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error al cancelar la reserva.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // ==========================================
  // OPERACIONES: EDICIÓN DE HUÉSPEDES
  // ==========================================
  const handleUpdateGuest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !editingGuest) return
    setActionLoading(true)

    try {
      const { error } = await supabase
        .from('guests')
        .update({
          full_name: editingGuest.full_name,
          document_id: editingGuest.document_id,
          phone: editingGuest.phone,
          email: editingGuest.email
        })
        .eq('id', editingGuest.id)
        .eq('tenant_id', user.tenant_id)

      if (error) throw error

      showToast('Información de huésped actualizada.')
      setEditingGuest(null)
      await fetchFrontDeskData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error al actualizar el huésped.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // ==========================================
  // CÁLCULO DINÁMICO DE TARIFAS (WIZARD)
  // ==========================================
  const calculateNights = (inDate: string, outDate: string): number => {
    if (!inDate || !outDate) return 0
    const start = new Date(inDate)
    const end = new Date(outDate)
    const diffTime = end.getTime() - start.getTime()
    if (diffTime <= 0) return 0
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  }

  useEffect(() => {
    const nights = calculateNights(wizardCheckIn, wizardCheckOut)
    const room = rooms.find(r => r.id === wizardRoomId)
    const price = room ? getRoomPrice(room) : 0
    
    if (nights > 0 && price > 0) {
      setWizardTotalAmount((nights * price).toFixed(2))
    } else {
      setWizardTotalAmount('')
    }
  }, [wizardRoomId, wizardCheckIn, wizardCheckOut, rooms])

  const generateRandomPin = () => {
    const random = Math.floor(1000 + Math.random() * 9000).toString()
    setWizardRoomPin(random)
  }

  // ==========================================
  // OPERACIÓN: CREACIÓN DE RESERVA (WIZARD)
  // ==========================================
  const handleCreateBookingWizard = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setActionLoading(true)

    try {
      let guestId = selectedGuestId

      if (isNewGuest) {
        if (!wizardGuestName.trim()) throw new Error('El nombre del huésped es obligatorio.')
        
        const { data: insertedGuest, error: guestError } = await supabase
          .from('guests')
          .insert({
            tenant_id: user.tenant_id,
            full_name: wizardGuestName.trim(),
            document_id: wizardGuestDoc.trim() || null,
            phone: wizardGuestPhone.trim() || null,
            email: wizardGuestEmail.trim() || null
          })
          .select()
          .single()

        if (guestError || !insertedGuest) throw guestError || new Error('Error al registrar huésped.')
        guestId = insertedGuest.id
      }

      if (!guestId) throw new Error('Debe seleccionar o registrar un huésped.')
      if (!wizardRoomId) throw new Error('Debe seleccionar una habitación.')

      const finalStatus = wizardAutoCheckIn ? 'checked_in' : 'confirmed'
      const checkInISO = new Date(wizardCheckIn + 'T14:00:00').toISOString()
      const checkOutISO = new Date(wizardCheckOut + 'T11:00:00').toISOString()

      const { error: bookingError } = await supabase
        .from('bookings')
        .insert({
          tenant_id: user.tenant_id,
          guest_id: guestId,
          room_id: wizardRoomId,
          check_in: checkInISO,
          check_out: checkOutISO,
          total_amount: parseFloat(wizardTotalAmount) || 0,
          status: finalStatus,
          room_pin: wizardRoomPin.trim() || null,
          is_pin_configured: !!wizardRoomPin.trim()
        })

      if (bookingError) throw bookingError

      if (wizardAutoCheckIn) {
        const { error: roomError } = await supabase
          .from('rooms')
          .update({ status: 'occupied' })
          .eq('id', wizardRoomId)
          .eq('tenant_id', user.tenant_id)

        if (roomError) throw roomError
      }

      showToast(wizardAutoCheckIn ? 'Reserva y Check-In completados.' : 'Reserva confirmada con éxito.')
      
      setSelectedGuestId('')
      setIsNewGuest(false)
      setWizardGuestName('')
      setWizardGuestDoc('')
      setWizardGuestPhone('')
      setWizardGuestEmail('')
      setWizardRoomId('')
      setWizardCheckIn('')
      setWizardCheckOut('')
      setWizardTotalAmount('')
      setWizardRoomPin('')
      setWizardAutoCheckIn(false)

      setActiveTab('rooms')
      await fetchFrontDeskData(user.tenant_id)

    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error al procesar el asistente.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // ==========================================
  // FILTRADO DINÁMICO DE PESTAÑAS (MEMORIZADO)
  // ==========================================
  const filteredRooms = useMemo(() => {
    if (!searchQuery.trim()) return rooms
    return rooms.filter(r => 
      r.room_number.includes(searchQuery) || 
      r.room_type.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [rooms, searchQuery])

  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      const matchStatus = bookingFilterStatus === 'all' || b.status === bookingFilterStatus
      const guestName = b.guests?.full_name.toLowerCase() || ''
      const roomNum = b.rooms?.room_number || ''
      const matchSearch = guestName.includes(searchQuery.toLowerCase()) || roomNum.includes(searchQuery)
      return matchStatus && matchSearch
    })
  }, [bookings, bookingFilterStatus, searchQuery])

  const filteredGuestsList = useMemo(() => {
    if (!searchQuery.trim()) return guests
    return guests.filter(g => 
      g.full_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (g.document_id && g.document_id.includes(searchQuery)) ||
      g.phone.includes(searchQuery) ||
      g.email.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [guests, searchQuery])

  const availableRoomsForBooking = useMemo(() => {
    return rooms.filter(r => r.status === 'available')
  }, [rooms])

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-100 text-slate-800'}`}>
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold tracking-wide animate-pulse">Cargando Front Desk y Reservas...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 p-4 sm:p-8 relative overflow-hidden ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      <div className={`absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[140px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-indigo-900/10' : 'bg-indigo-300/20'}`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[160px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-emerald-900/10' : 'bg-emerald-300/15'}`} />

      {toast && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 p-4 rounded-2xl shadow-2xl backdrop-blur-md border animate-fadeIn ${
          toast.type === 'success' 
            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' 
            : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
        }`}>
          <span className="text-lg">{toast.type === 'success' ? '✅' : '❌'}</span>
          <span className="text-sm font-bold">{toast.message}</span>
        </div>
      )}

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <header className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 rounded-3xl backdrop-blur-2xl border transition-all duration-500 shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/70 border-slate-200/80 shadow-slate-200/50'}`}>
          <div className="flex items-center space-x-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-md ${darkMode ? 'bg-gradient-to-tr from-indigo-600 to-emerald-500 text-white' : 'bg-gradient-to-tr from-indigo-500 to-emerald-400 text-white'}`}>
              🛎️
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight">Front Desk / Recepción</h1>
              <p className={`text-xs sm:text-sm mt-0.5 font-medium ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Usuario activo: <span className="text-indigo-500 dark:text-indigo-400 font-bold">{user?.full_name}</span> • Rol: {user?.role}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button 
              onClick={() => router.push('/inventory')}
              className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm transition border ${darkMode ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'}`}
            >
              Ir a Inventarios 📦
            </button>
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className={`p-3 rounded-xl border transition-all duration-300 flex items-center justify-center ${darkMode ? 'bg-white/5 border-white/10 text-yellow-300 hover:bg-white/10' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'}`}
            >
              {darkMode ? '☀️ Claro' : '🌙 Oscuro'}
            </button>
            <button 
              onClick={async () => { await supabase.auth.signOut(); router.push('/login'); }}
              className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 border ${
                darkMode 
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500 hover:text-white' 
                  : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white'
              }`}
            >
              Cerrar Sesión
            </button>
          </div>
        </header>

        <div className={`flex flex-wrap gap-2 p-1.5 rounded-2xl backdrop-blur-xl border transition-all duration-500 ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-slate-200/60 border-slate-200'}`}>
          <button 
            onClick={() => { setActiveTab('rooms'); setSearchQuery(''); }}
            className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'rooms' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            🛏️ Matriz de Habitaciones
          </button>
          <button 
            onClick={() => { setActiveTab('bookings'); setSearchQuery(''); }}
            className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'bookings' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            📅 Control de Estadías
          </button>
          <button 
            onClick={() => { setActiveTab('guests'); setSearchQuery(''); }}
            className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'guests' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            👥 Directorio de Huéspedes
          </button>
          <button 
            onClick={() => { setActiveTab('new-booking'); setSearchQuery(''); }}
            className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'new-booking' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            🌟 Nueva Reserva / Check-In
          </button>
        </div>

        {activeTab !== 'new-booking' && (
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <span className="absolute left-4 top-3.5 text-slate-400">🔍</span>
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={
                  activeTab === 'rooms' 
                    ? 'Buscar por número o tipo de habitación...' 
                    : activeTab === 'bookings' 
                    ? 'Buscar por huésped o habitación...' 
                    : 'Buscar huésped por nombre, identificación o contacto...'
                }
                className={`w-full pl-11 pr-4 py-3 rounded-xl text-sm border focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all ${
                  darkMode ? 'bg-white/[0.03] border-white/10 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-800 placeholder-slate-400'
                }`}
              />
            </div>

            {activeTab === 'bookings' && (
              <select
                value={bookingFilterStatus}
                onChange={e => setBookingFilterStatus(e.target.value)}
                className={`px-4 py-3 rounded-xl text-sm border focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all ${
                  darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <option value="all">Todos los Estados</option>
                <option value="pending">Pendientes</option>
                <option value="confirmed">Confirmados</option>
                <option value="checked_in">En Casa (Checked-In)</option>
                <option value="checked_out">Salidos (Checked-Out)</option>
                <option value="cancelled">Cancelados</option>
              </select>
            )}
          </div>
        )}

        {activeTab === 'rooms' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-extrabold tracking-wide">Plano de Habitaciones</h2>
              <div className="flex gap-2 text-xs font-semibold">
                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 rounded-full">Disponibles</span>
                <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 rounded-full">Ocupadas</span>
                <span className="px-3 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/25 rounded-full">Limpieza</span>
                <span className="px-3 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/25 rounded-full">Mantenimiento</span>
              </div>
            </div>

            {filteredRooms.length === 0 ? (
              <div className={`p-12 rounded-3xl text-center border ${darkMode ? 'bg-white/[0.01] border-white/5 text-slate-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                No se registraron habitaciones coincidentes.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredRooms.map((room) => {
                  const activeBooking = getActiveRoomBooking(room.id)
                  
                  const statusColors = {
                    available: {
                      card: darkMode ? 'bg-emerald-950/25 border-emerald-500/30' : 'bg-emerald-50/60 border-emerald-200',
                      badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
                      accent: 'text-emerald-500'
                    },
                    occupied: {
                      card: darkMode ? 'bg-indigo-950/20 border-indigo-500/30' : 'bg-blue-50/70 border-blue-200',
                      badge: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25',
                      accent: 'text-indigo-400'
                    },
                    cleaning: {
                      card: darkMode ? 'bg-amber-950/20 border-amber-500/30' : 'bg-amber-50/70 border-amber-200',
                      badge: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
                      accent: 'text-amber-400'
                    },
                    maintenance: {
                      card: darkMode ? 'bg-rose-950/20 border-rose-500/30' : 'bg-rose-50/70 border-rose-200',
                      badge: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
                      accent: 'text-rose-400'
                    }
                  }

                  const activeColor = statusColors[room.status] || {
                    card: darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200',
                    badge: 'bg-slate-500/10 text-slate-400 border-slate-500/25',
                    accent: 'text-slate-400'
                  }

                  return (
                    <div 
                      key={room.id} 
                      className={`p-5 rounded-3xl border shadow-md flex flex-col justify-between transition-all duration-300 ${activeColor.card}`}
                    >
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <h3 className="text-xl font-black">Habitáculo {room.room_number}</h3>
                          <span className={`text-[10px] px-2.5 py-1 rounded-lg uppercase font-bold border ${activeColor.badge}`}>
                            {room.room_type}
                          </span>
                        </div>

                        <p className="text-xs font-semibold mb-4">
                          Estado actual: <strong className={`uppercase ${activeColor.accent}`}>{room.status}</strong>
                        </p>

                        {room.status === 'occupied' && activeBooking ? (
                          <div className={`p-3 rounded-2xl mb-4 border text-xs leading-relaxed ${darkMode ? 'bg-black/40 border-white/5' : 'bg-white/80 border-slate-200'}`}>
                            <p className="font-extrabold text-indigo-400">👤 {activeBooking.guests?.full_name}</p>
                            <p className="text-[10px] text-slate-400 mt-1">
                              Acceso: {activeBooking.is_pin_configured ? `🔑 PIN [${activeBooking.room_pin}]` : 'PIN no configurado'}
                            </p>
                          </div>
                        ) : (
                          <div className={`p-3 rounded-2xl mb-4 border text-xs ${darkMode ? 'bg-black/20 border-white/5 text-slate-400' : 'bg-slate-100/50 border-slate-200/50 text-slate-500'}`}>
                            Tarifa: <strong className={darkMode ? 'text-white' : 'text-slate-800'}>Q {getRoomPrice(room).toFixed(2)}</strong> ({getRoomSeason(room)})
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-3 border-t dark:border-white/10 border-slate-200">
                        <button 
                          disabled={actionLoading}
                          onClick={() => handleUpdateRoomStatus(room.id, 'available')}
                          className={`text-[10px] font-bold py-2 rounded-xl border text-center transition-all ${
                            room.status === 'available' 
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 opacity-50' 
                              : 'bg-white/5 border-white/10 hover:bg-emerald-500 hover:text-white dark:text-slate-300'
                          }`}
                        >
                          Habilitar
                        </button>
                        <button 
                          disabled={actionLoading}
                          onClick={() => handleUpdateRoomStatus(room.id, 'cleaning')}
                          className={`text-[10px] font-bold py-2 rounded-xl border text-center transition-all ${
                            room.status === 'cleaning' 
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/25 opacity-50' 
                              : 'bg-white/5 border-white/10 hover:bg-amber-500 hover:text-white dark:text-slate-300'
                          }`}
                        >
                          Limpieza
                        </button>
                        <button 
                          disabled={actionLoading}
                          onClick={() => handleUpdateRoomStatus(room.id, 'maintenance')}
                          className={`text-[10px] font-bold py-2 rounded-xl border text-center transition-all col-span-2 ${
                            room.status === 'maintenance' 
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/25 opacity-50' 
                              : 'bg-white/5 border-white/10 hover:bg-rose-500 hover:text-white dark:text-slate-300'
                          }`}
                        >
                          Mantenimiento Técnico
                        </button>
                      </div>

                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold tracking-wide">Workflow de Reservas y Estadías</h2>
            
            {filteredBookings.length === 0 ? (
              <div className={`p-12 rounded-3xl text-center border ${darkMode ? 'bg-white/[0.01] border-white/5 text-slate-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                No hay reservas cargadas bajo los filtros seleccionados.
              </div>
            ) : (
              <div className={`rounded-3xl overflow-hidden border shadow-xl ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-xs uppercase tracking-wider font-extrabold ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-slate-100/80 border-slate-200 text-slate-600'}`}>
                        <th className="p-4">Huésped Principal</th>
                        <th className="p-4">Alojamiento</th>
                        <th className="p-4">Fechas (In / Out)</th>
                        <th className="p-4">Tarifa de Estadía</th>
                        <th className="p-4">PIN Cerradura</th>
                        <th className="p-4">Estado</th>
                        <th className="p-4 text-center">Gestión Operativa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/40 dark:divide-white/5 text-sm font-medium">
                      {filteredBookings.map((b) => (
                        <tr key={b.id} className={`transition-colors ${darkMode ? 'hover:bg-white/[0.01]' : 'hover:bg-slate-50'}`}>
                          <td className="p-4">
                            <span className="block font-bold">{b.guests?.full_name || 'Desconocido'}</span>
                            <span className="block text-xs text-slate-400 mt-0.5">📞 {b.guests?.phone || 'Sin teléfono'}</span>
                          </td>
                          <td className="p-4">
                            <span className="text-indigo-400 font-bold">Habitación {b.rooms?.room_number || 'N/A'}</span>
                            <span className={`block text-[10px] uppercase font-semibold text-slate-400 mt-0.5`}>
                              {b.rooms?.room_type}
                            </span>
                          </td>
                          <td className="p-4 text-xs">
                            <span className="block font-bold text-slate-300 dark:text-slate-300">Entrada: {new Date(b.check_in).toLocaleDateString()}</span>
                            <span className="block font-bold text-slate-500 mt-0.5">Salida: {new Date(b.check_out).toLocaleDateString()}</span>
                          </td>
                          <td className="p-4">
                            <span className="text-emerald-500 dark:text-emerald-400 font-bold">Q {b.total_amount.toFixed(2)}</span>
                          </td>
                          <td className="p-4 text-xs font-mono">
                            {b.is_pin_configured ? (
                              <span className="px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                                🔑 {b.room_pin}
                              </span>
                            ) : (
                              <span className="text-slate-500">Sin configurar</span>
                            )}
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-extrabold border ${
                              b.status === 'checked_in' 
                                ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' 
                                : b.status === 'checked_out' 
                                ? 'bg-slate-500/15 text-slate-400 border-slate-500/20'
                                : b.status === 'confirmed'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            }`}>
                              {b.status}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="flex justify-center gap-2">
                              {b.status === 'confirmed' && (
                                <button
                                  disabled={actionLoading}
                                  onClick={() => handleCheckIn(b)}
                                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-900 bg-emerald-400 hover:bg-emerald-300 transition-all shadow-md shadow-emerald-500/10"
                                >
                                  Check-In 🚪
                                </button>
                              )}
                              
                              {b.status === 'checked_in' && (
                                <button
                                  disabled={actionLoading}
                                  onClick={() => handleCheckOut(b)}
                                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-all shadow-md shadow-indigo-500/10"
                                >
                                  Check-Out 🧹
                                </button>
                              )}

                              {(b.status === 'pending' || b.status === 'confirmed') && (
                                <button
                                  disabled={actionLoading}
                                  onClick={() => handleCancelBooking(b)}
                                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-400 hover:text-white hover:bg-rose-600 transition-all"
                                >
                                  Anular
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
            )}
          </div>
        )}

        {activeTab === 'guests' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xl font-extrabold tracking-wide">Directorio Huéspedes</h2>
              
              {filteredGuestsList.length === 0 ? (
                <div className={`p-12 rounded-3xl text-center border ${darkMode ? 'bg-white/[0.01] border-white/5 text-slate-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                  Ningún huésped coincide con el término ingresado.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {filteredGuestsList.map(g => (
                    <div 
                      key={g.id} 
                      className={`p-5 rounded-3xl border flex flex-col justify-between transition-all duration-300 shadow-sm ${
                        darkMode ? 'bg-white/[0.03] border-white/10 hover:border-indigo-500/30' : 'bg-white border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-start">
                          <h4 className="text-base font-bold">{g.full_name}</h4>
                          <span className="text-[10px] text-slate-500 font-bold uppercase">
                            ID: {g.document_id || 'Sin documento'}
                          </span>
                        </div>
                        
                        <div className="mt-4 space-y-1.5 text-xs text-slate-400">
                          <p>📞 {g.phone || 'No especificado'}</p>
                          <p>✉️ {g.email || 'No especificado'}</p>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t dark:border-white/5 border-slate-100 flex gap-2">
                        <button
                          onClick={() => setEditingGuest(g)}
                          className={`w-full py-2 rounded-xl text-xs font-bold border transition-all ${
                            darkMode 
                              ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10' 
                              : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          Editar Datos ✍️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              {editingGuest ? (
                <div className={`p-6 rounded-3xl border shadow-xl sticky top-6 ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200'}`}>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold">Modificar Huésped</h3>
                    <button 
                      onClick={() => setEditingGuest(null)}
                      className="text-slate-400 hover:text-white font-extrabold text-sm"
                    >
                      Cancelar
                    </button>
                  </div>
                  
                  <form onSubmit={handleUpdateGuest} className="space-y-4">
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Nombre Completo</label>
                      <input 
                        type="text" 
                        required 
                        value={editingGuest.full_name} 
                        onChange={e => setEditingGuest({...editingGuest, full_name: e.target.value})}
                        className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">ID / Documento</label>
                      <input 
                        type="text" 
                        value={editingGuest.document_id || ''} 
                        onChange={e => setEditingGuest({...editingGuest, document_id: e.target.value})}
                        className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Teléfono Movil</label>
                      <input 
                        type="text" 
                        value={editingGuest.phone} 
                        onChange={e => setEditingGuest({...editingGuest, phone: e.target.value})}
                        className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Correo Electrónico</label>
                      <input 
                        type="email" 
                        value={editingGuest.email} 
                        onChange={e => setEditingGuest({...editingGuest, email: e.target.value})}
                        className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                      />
                    </div>

                    <button 
                      type="submit" 
                      disabled={actionLoading}
                      className="w-full py-3.5 mt-2 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-500 hover:to-emerald-400 disabled:opacity-50 transition-all shadow-lg"
                    >
                      {actionLoading ? 'Guardando...' : 'Actualizar Perfil 👤'}
                    </button>
                  </form>
                </div>
              ) : (
                <div className={`p-6 rounded-3xl border border-dashed text-center ${darkMode ? 'border-white/10 text-slate-500' : 'border-slate-300 text-slate-400'}`}>
                  Selecciona un huésped del listado para modificar sus datos o ver historial.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'new-booking' && (
          <div className="max-w-3xl mx-auto animate-fadeIn">
            <div className={`p-8 rounded-3xl border shadow-2xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
              
              <div className="flex items-center gap-3 mb-6">
                <span className="text-2xl">🌟</span>
                <div>
                  <h2 className="text-xl font-black">Asistente Front Desk</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Gestione y liquide reservas o check-ins inmediatos paso a paso</p>
                </div>
              </div>

              <form onSubmit={handleCreateBookingWizard} className="space-y-6">
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b dark:border-white/5 border-slate-200">
                    <h3 className="text-xs uppercase font-extrabold tracking-widest text-indigo-400">Paso 1: Identificación del Huésped</h3>
                    
                    <button 
                      type="button"
                      onClick={() => setIsNewGuest(!isNewGuest)}
                      className="text-xs font-bold text-indigo-400 hover:text-indigo-300 underline"
                    >
                      {isNewGuest ? 'Buscar Huésped Existente' : 'Registrar Huésped Nuevo'}
                    </button>
                  </div>

                  {isNewGuest ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold mb-1.5">Nombre Completo *</label>
                        <input 
                          type="text" 
                          required 
                          value={wizardGuestName}
                          onChange={e => setWizardGuestName(e.target.value)}
                          placeholder="Ej. Carlos Mendoza"
                          className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1.5">NIP / Documento Identidad</label>
                        <input 
                          type="text" 
                          value={wizardGuestDoc}
                          onChange={e => setWizardGuestDoc(e.target.value)}
                          placeholder="DPI / Pasaporte"
                          className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1.5">Teléfono Movil</label>
                        <input 
                          type="text" 
                          value={wizardGuestPhone}
                          onChange={e => setWizardGuestPhone(e.target.value)}
                          placeholder="+502 4444 3333"
                          className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1.5">Email corporativo/personal</label>
                        <input 
                          type="email" 
                          value={wizardGuestEmail}
                          onChange={e => setWizardGuestEmail(e.target.value)}
                          placeholder="carlos@correo.com"
                          className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold mb-1.5">Seleccionar de la Cartera de Huéspedes</label>
                      <select 
                        required={!isNewGuest}
                        value={selectedGuestId}
                        onChange={e => setSelectedGuestId(e.target.value)}
                        className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                      >
                        <option value="">-- Seleccionar Huésped --</option>
                        {guests.map(g => (
                          <option key={g.id} value={g.id}>
                            {g.full_name} ({g.document_id || 'Sin documento'})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs uppercase font-extrabold tracking-widest text-indigo-400 pb-2 border-b dark:border-white/5 border-slate-200">
                    Paso 2: Alojamiento Disponible
                  </h3>

                  <div>
                    <label className="block text-xs font-bold mb-1.5">Habitaciones Libres (&quot;available&quot;)</label>
                    <select 
                      required 
                      value={wizardRoomId}
                      onChange={e => setWizardRoomId(e.target.value)}
                      className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                    >
                      <option value="">-- Seleccionar Habitación --</option>
                      {availableRoomsForBooking.map(r => (
                        <option key={r.id} value={r.id}>
                          Habitación {r.room_number} • {r.room_type} • Costo: Q {getRoomPrice(r).toFixed(2)} / noche
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs uppercase font-extrabold tracking-widest text-indigo-400 pb-2 border-b dark:border-white/5 border-slate-200">
                    Paso 3: Fechas y Liquidación
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1.5">Fecha Check-In</label>
                      <input 
                        type="date" 
                        required 
                        value={wizardCheckIn}
                        onChange={e => setWizardCheckIn(e.target.value)}
                        className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5">Fecha Check-Out</label>
                      <input 
                        type="date" 
                        required 
                        value={wizardCheckOut}
                        onChange={e => setWizardCheckOut(e.target.value)}
                        className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1.5">Tarifa Total Calculada (Q)</label>
                      <input 
                        type="number" 
                        step="0.01"
                        required 
                        value={wizardTotalAmount}
                        onChange={e => setWizardTotalAmount(e.target.value)}
                        placeholder="0.00"
                        className={`w-full px-4 py-3 rounded-xl border text-sm font-bold text-emerald-500 dark:text-emerald-400 ${
                          darkMode ? 'bg-slate-950 border-white/10' : 'bg-slate-50 border-slate-200'
                        }`}
                      />
                    </div>
                    
                    <div>
                      <label className="block text-xs font-bold mb-1.5">PIN de Acceso Habitación (Opcional)</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          maxLength={6}
                          value={wizardRoomPin}
                          onChange={e => setWizardRoomPin(e.target.value.replace(/\D/g, ''))}
                          placeholder="Ej. 1234"
                          className={`w-full px-4 py-3 rounded-xl border text-sm font-mono ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                        />
                        <button
                          type="button"
                          onClick={generateRandomPin}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                            darkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-slate-100 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          Generar
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t dark:border-white/5 border-slate-200 pt-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox"
                      id="autoCheckIn"
                      checked={wizardAutoCheckIn}
                      onChange={e => setWizardAutoCheckIn(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                    />
                    <label htmlFor="autoCheckIn" className="text-xs font-semibold select-none cursor-pointer">
                      ¿Ejecutar Check-In Inmediato? (Coloca la habitación como ocupada desde hoy)
                    </label>
                  </div>

                  <button 
                    type="submit" 
                    disabled={actionLoading}
                    className="w-full py-4 rounded-2xl font-black text-sm text-white bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-500 hover:to-emerald-400 shadow-xl shadow-indigo-500/25 transition-all"
                  >
                    {actionLoading ? 'Procesando Estadía...' : 'Consolidar Reserva en Front Desk 🛎️'}
                  </button>
                </div>

              </form>

            </div>
          </div>
        )}

      </div>
    </div>
  )
}
