'use client'

import { useEffect, useState, useCallback } from 'react'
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
  item: string
  qty: number
}

interface Room {
  id: string
  room_number: string
  room_type: string
  status: 'available' | 'occupied' | 'cleaning' | 'maintenance'
  rate_id?: string
  amenities?: RoomAmenity[]
  is_event_saloon?: boolean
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

  const [trackedBooking, setTrackedBooking] = useState<Booking | null>(null)
  const [guestOrders, setGuestOrders] = useState<GuestOrder[]>([])
  const [guestActivities, setGuestActivities] = useState<GuestActivity[]>([])
  const [loadingTracking, setLoadingTracking] = useState(false)

  const [quickModalRoom, setQuickModalRoom] = useState<Room | null>(null)
  const [qGuestName, setQGuestName] = useState('')
  const [qGuestPhone, setQGuestPhone] = useState('')
  const [qCheckOut, setQCheckOut] = useState('')

  const [adminEditingRoom, setAdminEditingRoom] = useState<Room | null>(null)
  const [newRoomNumber, setNewRoomNumber] = useState('')
  const [newRoomType, setNewRoomType] = useState('Standard')
  const [newRoomIsSaloon, setNewRoomIsSaloon] = useState(false)
  const [newRoomAmenities, setNewRoomAmenities] = useState<RoomAmenity[]>([
    { item: 'Toallas de baño', qty: 2 },
    { item: 'Jabón corporal', qty: 2 },
    { item: 'Papel higiénico', qty: 1 }
  ])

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

  const getRoomPrice = (room: Room): number => {
    if (!room.room_rates) return 0
    if (Array.isArray(room.room_rates)) return room.room_rates[0]?.price_per_night || 0
    return room.room_rates.price_per_night || 0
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
      const { data: newGuest, error: gErr } = await supabase
        .from('guests')
        .insert({
          tenant_id: user.tenant_id,
          full_name: qGuestName.trim(),
          phone: qGuestPhone.trim() || 'Sin teléfono'
        })
        .select()
        .single()

      if (gErr || !newGuest) throw gErr || new Error('No se pudo crear huésped.')

      const pin = Math.floor(1000 + Math.random() * 9000).toString()
      const today = new Date().toISOString().split('T')[0]
      const outDate = qCheckOut || new Date(Date.now() + 86400000).toISOString().split('T')[0]

      const { error: bErr } = await supabase
        .from('bookings')
        .insert({
          tenant_id: user.tenant_id,
          guest_id: newGuest.id,
          room_id: quickModalRoom.id,
          check_in: today,
          check_out: outDate,
          status: 'checked_in',
          total_amount: getRoomPrice(quickModalRoom),
          room_pin: pin,
          is_pin_configured: true
        })

      if (bErr) throw bErr

      const { error: rErr } = await supabase
        .from('rooms')
        .update({ status: 'occupied' })
        .eq('id', quickModalRoom.id)

      if (rErr) throw rErr

      showToast(`¡Check-in express exitoso! PIN: ${pin}`)
      setQuickModalRoom(null)
      setQGuestName('')
      setQGuestPhone('')
      setQCheckOut('')
      await fetchFrontDeskData(user.tenant_id)

    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error en asignación express', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleSaveAdminRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setActionLoading(true)

    try {
      if (adminEditingRoom) {
        const { error } = await supabase
          .from('rooms')
          .update({
            room_number: newRoomNumber,
            room_type: newRoomType,
            is_event_saloon: newRoomIsSaloon,
            amenities: newRoomAmenities
          })
          .eq('id', adminEditingRoom.id)
        if (error) throw error
        showToast('Habitación actualizada.')
      } else {
        const { error } = await supabase
          .from('rooms')
          .insert({
            tenant_id: user.tenant_id,
            room_number: newRoomNumber,
            room_type: newRoomType,
            status: 'available',
            is_event_saloon: newRoomIsSaloon,
            amenities: newRoomAmenities
          })
        if (error) throw error
        showToast('Nueva unidad registrada.')
      }

      setAdminEditingRoom(null)
      setNewRoomNumber('')
      setNewRoomType('Standard')
      setNewRoomIsSaloon(false)
      await fetchFrontDeskData(user.tenant_id)

    } catch (err: unknown) {
      const errorObj = err as Error
      showToast(errorObj.message || 'Error al guardar unidad', 'error')
    } finally {
      setActionLoading(false)
    }
  }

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
          <button 
            onClick={() => setActiveTab('rooms')}
            className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'rooms' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-400 hover:text-white'}`}
          >
            🛏️ Mapa de Unidades & Tracking
          </button>
          <button 
            onClick={() => setActiveTab('bookings')}
            className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'bookings' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-400 hover:text-white'}`}
          >
            📅 Reservas & Check-In/Out
          </button>
          <button 
            onClick={() => setActiveTab('guests')}
            className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'guests' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-400 hover:text-white'}`}
          >
            👥 Huéspedes
          </button>
          {isAdmin && (
            <button 
              onClick={() => setActiveTab('admin-rooms')}
              className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition ${activeTab === 'admin-rooms' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/25' : 'text-emerald-400 hover:bg-emerald-500/10'}`}
            >
              ⚙️ Configurar Habitaciones & Inventario (Admin)
            </button>
          )}
        </div>

        {/* TAB 1 */}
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
                          <div className="mt-3 text-xs text-slate-400">
                            <p>Tipo: <strong className="text-white">{room.room_type}</strong></p>
                            <p className="mt-0.5">Tarifa: <strong className="text-emerald-400">Q {getRoomPrice(room).toFixed(2)}</strong> / noche</p>
                            {room.status === 'available' && (
                              <p className="text-[10px] text-indigo-400 font-bold mt-2">⚡ Click para Asignación Express</p>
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

            <div>
              <div className={`p-6 rounded-3xl border shadow-xl sticky top-6 ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
                <h3 className="text-lg font-bold mb-3">📡 Tracking de Consumos & Estadía</h3>
                
                {trackedBooking ? (
                  <div className="space-y-4 text-xs">
                    <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
                      <p className="font-bold text-sm text-indigo-400">{trackedBooking.guests?.full_name}</p>
                      <p className="text-slate-400 mt-0.5">Habitación: #{trackedBooking.rooms?.room_number}</p>
                      <p className="text-slate-400">PIN Cerradura: <span className="font-mono text-white font-bold">{trackedBooking.room_pin || 'N/A'}</span></p>
                    </div>

                    {loadingTracking ? (
                      <p className="text-center py-4 text-slate-400">Sincronizando consumos...</p>
                    ) : (
                      <div className="space-y-3">
                        <div className={`p-3 rounded-2xl border ${darkMode ? 'bg-black/20 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                          <h4 className="font-bold mb-2 text-amber-400">🍔 Comandas / Room Service ({guestOrders.length})</h4>
                          {guestOrders.length === 0 ? (
                            <p className="text-slate-500 text-[11px]">Sin pedidos registrados.</p>
                          ) : (
                            <ul className="space-y-1.5">
                              {guestOrders.map(ord => (
                                <li key={ord.id} className="flex justify-between items-center text-[11px]">
                                  <span className="capitalize">{ord.order_type} ({ord.status})</span>
                                  <span className="font-bold text-emerald-400">Q {ord.total_amount}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className={`p-3 rounded-2xl border ${darkMode ? 'bg-black/20 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                          <h4 className="font-bold mb-2 text-purple-400">🧗 Actividades / Tours ({guestActivities.length})</h4>
                          {guestActivities.length === 0 ? (
                            <p className="text-slate-500 text-[11px]">Sin tours programados.</p>
                          ) : (
                            <ul className="space-y-1.5">
                              {guestActivities.map(act => (
                                <li key={act.id} className="text-[11px]">
                                  • <strong>{act.activities?.title}</strong> ({act.status})
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}

                    <button 
                      onClick={() => setTrackedBooking(null)}
                      className="w-full py-2 rounded-xl border border-white/10 text-slate-400 hover:text-white"
                    >
                      Cerrar Panel
                    </button>
                  </div>
                ) : (
                  <p className="text-slate-400 text-xs py-8 text-center border border-dashed border-white/10 rounded-2xl">
                    Haz clic en cualquier <strong>habitación ocupada</strong> del plano para rastrear en tiempo real sus pedidos de restaurante, room service y tours.
                  </p>
                )}
              </div>
            </div>

          </div>
        )}

        {/* MODAL QUICK ASSIGN */}
        {quickModalRoom && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
            <div className={`max-w-md w-full p-6 rounded-3xl border shadow-2xl ${darkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold">⚡ Asignación Express (Hab. {quickModalRoom.room_number})</h3>
                <button onClick={() => setQuickModalRoom(null)} className="text-slate-400 hover:text-white font-bold">✕</button>
              </div>

              <form onSubmit={handleQuickAssign} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold mb-1">Nombre Completo del Huésped *</label>
                  <input 
                    type="text" 
                    required 
                    value={qGuestName} 
                    onChange={e => setQGuestName(e.target.value)}
                    placeholder="Ej. Ana Lucía Gómez"
                    className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Teléfono de Contacto</label>
                  <input 
                    type="text" 
                    value={qGuestPhone} 
                    onChange={e => setQGuestPhone(e.target.value)}
                    placeholder="+502 ..."
                    className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Fecha Prevista de Check-Out</label>
                  <input 
                    type="date" 
                    required 
                    value={qCheckOut} 
                    onChange={e => setQCheckOut(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  Tarifa por noche: <strong>Q {getRoomPrice(quickModalRoom).toFixed(2)}</strong>
                </div>

                <button 
                  type="submit" 
                  disabled={actionLoading}
                  className="w-full py-3 rounded-xl font-black text-xs text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg transition"
                >
                  {actionLoading ? 'Procesando...' : 'Confirmar Check-In Inmediato 🛎️'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 2 */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold tracking-wide">Gestión General de Reservas</h2>
            <div className={`rounded-3xl overflow-hidden border shadow-xl ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200'}`}>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className={`border-b uppercase font-extrabold ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600'}`}>
                    <th className="p-4">Huésped</th>
                    <th className="p-4">Unidad</th>
                    <th className="p-4">Fechas</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Estado</th>
                    <th className="p-4 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-medium">
                  {bookings.map(b => (
                    <tr key={b.id} className={darkMode ? 'hover:bg-white/[0.01]' : 'hover:bg-slate-50'}>
                      <td className="p-4 font-bold">{b.guests?.full_name}</td>
                      <td className="p-4 text-indigo-400 font-bold">Unidad #{b.rooms?.room_number}</td>
                      <td className="p-4">{new Date(b.check_in).toLocaleDateString()} ➔ {new Date(b.check_out).toLocaleDateString()}</td>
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
                            showToast('Check-out realizado (En limpieza)')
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

        {/* TAB 3 */}
        {activeTab === 'guests' && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold tracking-wide">Directorio de Huéspedes Registrados</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {guests.map(g => (
                <div key={g.id} className={`p-4 rounded-2xl border ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
                  <h4 className="font-bold">{g.full_name}</h4>
                  <p className="text-xs text-slate-400 mt-1">📞 {g.phone}</p>
                  <p className="text-xs text-slate-400">✉️ {g.email || 'Sin correo'}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: ADMIN ROOMS */}
        {activeTab === 'admin-rooms' && isAdmin && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className={`p-6 rounded-3xl border shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
              <h2 className="text-xl font-black mb-2">⚙️ Panel Administrador: Unidades e Inventario de Habitación</h2>
              <p className="text-xs text-slate-400 mb-6">Cree o configure unidades habitacionales o salones de eventos, asignando las amenidades e ítems de inventario que contienen (toallas, jabones, papel, etc.).</p>

              <form onSubmit={handleSaveAdminRoom} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold mb-1">Número / Identificador *</label>
                    <input 
                      type="text" 
                      required 
                      value={newRoomNumber}
                      onChange={e => setNewRoomNumber(e.target.value)}
                      placeholder="Ej. 105 o Salón Imperial"
                      className={`w-full px-3 py-2.5 rounded-xl border ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Tipo de Unidad</label>
                    <input 
                      type="text" 
                      value={newRoomType}
                      onChange={e => setNewRoomType(e.target.value)}
                      placeholder="Suite, Doble, Ejecutivo..."
                      className={`w-full px-3 py-2.5 rounded-xl border ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox"
                    id="isSaloon"
                    checked={newRoomIsSaloon}
                    onChange={e => setNewRoomIsSaloon(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <label htmlFor="isSaloon" className="font-bold select-none cursor-pointer">
                    ¿Es un Salón de Eventos o Espacio Especial?
                  </label>
                </div>

                <div className="p-4 rounded-2xl bg-black/20 border border-white/5 space-y-3">
                  <h4 className="font-extrabold text-indigo-400">Inventario / Amenidades Iniciales de la Unidad</h4>
                  <p className="text-[11px] text-slate-400">Define los suministros que forman parte de esta unidad y que se relacionan con el almacén.</p>
                  
                  {newRoomAmenities.map((am, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <input 
                        type="text" 
                        value={am.item}
                        onChange={e => {
                          const updated = [...newRoomAmenities]
                          updated[idx].item = e.target.value
                          setNewRoomAmenities(updated)
                        }}
                        placeholder="Nombre del insumo (Ej. Toalla de baño)"
                        className={`flex-1 px-3 py-2 rounded-xl border ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                      />
                      <input 
                        type="number" 
                        min="1"
                        value={am.qty}
                        onChange={e => {
                          const updated = [...newRoomAmenities]
                          updated[idx].qty = parseInt(e.target.value) || 1
                          setNewRoomAmenities(updated)
                        }}
                        className={`w-20 px-3 py-2 rounded-xl border ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                      />
                      <button 
                        type="button"
                        onClick={() => setNewRoomAmenities(newRoomAmenities.filter((_, i) => i !== idx))}
                        className="text-rose-400 px-2 py-1 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}

                  <button 
                    type="button"
                    onClick={() => setNewRoomAmenities([...newRoomAmenities, { item: '', qty: 1 }])}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/5 border border-white/10 hover:bg-white/10"
                  >
                    + Añadir otro insumo/amenidad
                  </button>
                </div>

                <button 
                  type="submit" 
                  disabled={actionLoading}
                  className="w-full py-3 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-lg transition"
                >
                  {actionLoading ? 'Guardando...' : 'Guardar Unidad Habitacional / Salón 💾'}
                </button>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
