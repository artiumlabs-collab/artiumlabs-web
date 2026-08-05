'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

interface UserData {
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
  status: string
  room_rates?: RoomRate | null
}

interface Booking {
  id: string
  check_in: string
  check_out: string
  status: string
  total_amount: number
  guests: { full_name: string; phone: string } | null
  rooms: { room_number: string } | null
}

export default function ReceptionDashboard() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<UserData | null>(null)
  const [activeTab, setActiveTab] = useState<'rooms' | 'bookings' | 'new-booking'>('rooms')
  const [darkMode, setDarkMode] = useState(true)

  // Estado para el formulario de nueva reserva
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [selectedRoomId, setSelectedRoomId] = useState('')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [totalAmount, setTotalAmount] = useState('')

  const router = useRouter()

  const fetchData = useCallback(async (tenantId: string) => {
    const { data: roomsData } = await supabase
      .from('rooms')
      .select('*, room_rates(season_name, price_per_night)')
      .eq('tenant_id', tenantId)
      .order('room_number', { ascending: true })

    setRooms((roomsData as Room[]) || [])

    const { data: bookingsData } = await supabase
      .from('bookings')
      .select('id, check_in, check_out, status, total_amount, guests(full_name, phone), rooms(room_number)')
      .eq('tenant_id', tenantId)
      .order('check_in', { ascending: false })

    setBookings((bookingsData as unknown as Booking[]) || [])
  }, [])

  useEffect(() => {
    async function checkUserAndFetchData() {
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
      await fetchData(userData.tenant_id)
      setLoading(false)
    }

    checkUserAndFetchData()
  }, [router, fetchData])

  const updateRoomStatus = async (roomId: string, newStatus: string) => {
    const { error } = await supabase
      .from('rooms')
      .update({ status: newStatus })
      .eq('id', roomId)

    if (error) {
      alert('Error al actualizar estado: ' + error.message)
    } else {
      setRooms(rooms.map(room => room.id === roomId ? { ...room, status: newStatus } : room))
    }
  }

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    try {
      const { data: guestData, error: guestError } = await supabase
        .from('guests')
        .insert({
          tenant_id: user.tenant_id,
          full_name: guestName,
          email: guestEmail,
          phone: guestPhone
        })
        .select()
        .single()

      if (guestError) throw guestError

      const { error: bookingError } = await supabase
        .from('bookings')
        .insert({
          tenant_id: user.tenant_id,
          guest_id: guestData.id,
          room_id: selectedRoomId,
          check_in: new Date(checkIn).toISOString(),
          check_out: new Date(checkOut).toISOString(),
          total_amount: parseFloat(totalAmount),
          status: 'confirmed'
        })

      if (bookingError) throw bookingError

      await supabase.from('rooms').update({ status: 'occupied' }).eq('id', selectedRoomId)

      alert('¡Reserva creada con éxito!')
      
      setGuestName('')
      setGuestEmail('')
      setGuestPhone('')
      setSelectedRoomId('')
      setCheckIn('')
      setCheckOut('')
      setTotalAmount('')
      setActiveTab('rooms')
      
      await fetchData(user.tenant_id)

    } catch (err: unknown) {
      const errorObj = err as Error
      alert('Error al procesar la reserva: ' + errorObj.message)
    }
  }

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-100 text-slate-800'}`}>
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium tracking-wide">Cargando panel de recepción...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 p-4 sm:p-8 relative overflow-hidden ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Fondo Ambiental Dinámico de Lujo */}
      <div className={`absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[140px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-indigo-900/10' : 'bg-indigo-300/30'}`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[160px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-emerald-900/10' : 'bg-emerald-300/20'}`} />

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        
        {/* Cabecera / Header Glassmorphism */}
        <header className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 rounded-3xl backdrop-blur-2xl border transition-all duration-500 shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/70 border-slate-200/80 shadow-slate-200/50'}`}>
          <div className="flex items-center space-x-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-md ${darkMode ? 'bg-gradient-to-tr from-indigo-600 to-emerald-500 text-white' : 'bg-gradient-to-tr from-indigo-500 to-emerald-400 text-white'}`}>
              🏨
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Panel de Recepción</h1>
              <p className={`text-xs sm:text-sm mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Bienvenido, <span className="font-semibold text-indigo-500 dark:text-indigo-400">{user?.full_name}</span> ({user?.role})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            {/* Botón de Modo Oscuro / Claro */}
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2.5 rounded-xl border transition-all duration-300 flex items-center justify-center ${darkMode ? 'bg-white/5 border-white/10 text-yellow-300 hover:bg-white/10' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'}`}
              title="Cambiar modo claro/oscuro"
            >
              {darkMode ? '☀️' : '🌙'}
            </button>

            {/* Cerrar Sesión */}
            <button 
              onClick={async () => { await supabase.auth.signOut(); router.push('/login'); }}
              className={`px-4 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-300 border ${
                darkMode 
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500 hover:text-white' 
                  : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white'
              }`}
            >
              Cerrar Sesión
            </button>
          </div>
        </header>

        {/* Pestañas de Navegación Pasteles con Estilo Glass */}
        <div className={`flex flex-wrap gap-2 p-1.5 rounded-2xl backdrop-blur-xl border transition-all duration-500 ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-slate-200/60 border-slate-200'}`}>
          <button 
            onClick={() => setActiveTab('rooms')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'rooms' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            🛏️ Habitaciones
          </button>
          <button 
            onClick={() => setActiveTab('bookings')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'bookings' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            📅 Reservas
          </button>
          <button 
            onClick={() => setActiveTab('new-booking')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'new-booking' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            ➕ Nueva Reserva
          </button>
        </div>

        {/* VISTA 1: HABITACIONES */}
        {activeTab === 'rooms' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold tracking-wide">Estado de Habitaciones</h2>
            {rooms.length === 0 ? (
              <div className={`p-8 rounded-3xl backdrop-blur-xl border text-center ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-white/70 border-slate-200 text-slate-500'}`}>
                No hay habitaciones registradas. Agrégalas en la tabla `rooms` de Supabase.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {rooms.map((room) => {
                  // Paleta de tonos pastel claros para los estados
                  const statusStyles: Record<string, { cardBg: string; badgeBg: string; text: string }> = {
                    available: {
                      cardBg: darkMode ? 'bg-emerald-950/20 border-emerald-500/30 hover:border-emerald-500/60' : 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-300',
                      badgeBg: darkMode ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' : 'bg-emerald-100 text-emerald-800 border-emerald-200',
                      text: darkMode ? 'text-emerald-400' : 'text-emerald-700'
                    },
                    occupied: {
                      cardBg: darkMode ? 'bg-indigo-950/20 border-indigo-500/30 hover:border-indigo-500/60' : 'bg-blue-50/70 border-blue-200 hover:border-blue-300',
                      badgeBg: darkMode ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20' : 'bg-blue-100 text-blue-800 border-blue-200',
                      text: darkMode ? 'text-indigo-400' : 'text-blue-700'
                    },
                    cleaning: {
                      cardBg: darkMode ? 'bg-amber-950/20 border-amber-500/30 hover:border-amber-500/60' : 'bg-amber-50/70 border-amber-200 hover:border-amber-300',
                      badgeBg: darkMode ? 'bg-amber-500/10 text-amber-300 border-amber-500/20' : 'bg-amber-100 text-amber-800 border-amber-200',
                      text: darkMode ? 'text-amber-400' : 'text-amber-700'
                    },
                    maintenance: {
                      cardBg: darkMode ? 'bg-rose-950/20 border-rose-500/30 hover:border-rose-500/60' : 'bg-rose-50/70 border-rose-200 hover:border-rose-300',
                      badgeBg: darkMode ? 'bg-rose-500/10 text-rose-300 border-rose-500/20' : 'bg-rose-100 text-rose-800 border-rose-200',
                      text: darkMode ? 'text-rose-400' : 'text-rose-700'
                    },
                  }

                  const style = statusStyles[room.status] || {
                    cardBg: darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/70 border-slate-200',
                    badgeBg: darkMode ? 'bg-white/10 text-white border-white/20' : 'bg-slate-100 text-slate-800 border-slate-200',
                    text: darkMode ? 'text-slate-300' : 'text-slate-700'
                  }

                  return (
                    <div key={room.id} className={`p-5 rounded-3xl backdrop-blur-xl border transition-all duration-300 shadow-sm flex flex-col justify-between ${style.cardBg}`}>
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <span className="text-xl font-bold">Hab. {room.room_number}</span>
                          <span className={`text-[10px] px-2.5 py-1 rounded-lg uppercase font-semibold border ${style.badgeBg}`}>
                            {room.room_type}
                          </span>
                        </div>
                        <p className={`text-xs mb-3 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                          Estado: <strong className={`capitalize ${style.text}`}>{room.status}</strong>
                        </p>
                        {room.room_rates && (
                          <div className={`p-2.5 rounded-xl text-xs mb-4 border ${darkMode ? 'bg-black/20 border-white/5 text-slate-300' : 'bg-white/60 border-slate-200/60 text-slate-600'}`}>
                            Tarifa: <span className="font-semibold">${room.room_rates.price_per_night}</span> ({room.room_rates.season_name})
                          </div>
                        )}
                      </div>

                      <div className={`grid grid-cols-2 gap-1.5 pt-3 border-t ${darkMode ? 'border-white/10' : 'border-slate-200/60'}`}>
                        <button onClick={() => updateRoomStatus(room.id, 'available')} className={`text-[11px] font-medium py-1.5 px-2 rounded-xl transition border ${darkMode ? 'bg-white/5 border-white/10 hover:bg-emerald-500/20 hover:text-emerald-300' : 'bg-white/80 border-slate-200 hover:bg-emerald-100 hover:text-emerald-800'}`}>Libre</button>
                        <button onClick={() => updateRoomStatus(room.id, 'occupied')} className={`text-[11px] font-medium py-1.5 px-2 rounded-xl transition border ${darkMode ? 'bg-white/5 border-white/10 hover:bg-indigo-500/20 hover:text-indigo-300' : 'bg-white/80 border-slate-200 hover:bg-indigo-100 hover:text-indigo-800'}`}>Ocupada</button>
                        <button onClick={() => updateRoomStatus(room.id, 'cleaning')} className={`text-[11px] font-medium py-1.5 px-2 rounded-xl transition border ${darkMode ? 'bg-white/5 border-white/10 hover:bg-amber-500/20 hover:text-amber-300' : 'bg-white/80 border-slate-200 hover:bg-amber-100 hover:text-amber-800'}`}>Limpieza</button>
                        <button onClick={() => updateRoomStatus(room.id, 'maintenance')} className={`text-[11px] font-medium py-1.5 px-2 rounded-xl transition border ${darkMode ? 'bg-white/5 border-white/10 hover:bg-rose-500/20 hover:text-rose-300' : 'bg-white/80 border-slate-200 hover:bg-rose-100 hover:text-rose-800'}`}>Mantenimiento</button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* VISTA 2: LISTA DE RESERVAS */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold tracking-wide">Historial de Reservas</h2>
            {bookings.length === 0 ? (
              <div className={`p-8 rounded-3xl backdrop-blur-xl border text-center ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-white/70 border-slate-200 text-slate-500'}`}>
                No hay reservas registradas todavía.
              </div>
            ) : (
              <div className={`rounded-3xl overflow-hidden backdrop-blur-xl border shadow-sm ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white/80 border-slate-200'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-xs uppercase tracking-wider font-semibold ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-slate-100/80 border-slate-200 text-slate-600'}`}>
                        <th className="p-4">Huésped</th>
                        <th className="p-4">Teléfono</th>
                        <th className="p-4">Habitación</th>
                        <th className="p-4">Check-In</th>
                        <th className="p-4">Check-Out</th>
                        <th className="p-4">Total</th>
                        <th className="p-4">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/40 dark:divide-white/5 text-sm">
                      {bookings.map((b) => (
                        <tr key={b.id} className={`transition-colors ${darkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50'}`}>
                          <td className="p-4 font-medium">{b.guests?.full_name || 'Desconocido'}</td>
                          <td className={`p-4 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{b.guests?.phone || 'N/A'}</td>
                          <td className="p-4 font-bold">Hab. {b.rooms?.room_number || 'N/A'}</td>
                          <td className={`p-4 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>{new Date(b.check_in).toLocaleDateString()}</td>
                          <td className={`p-4 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>{new Date(b.check_out).toLocaleDateString()}</td>
                          <td className="p-4 font-semibold text-emerald-500 dark:text-emerald-400">${b.total_amount}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-lg text-xs uppercase font-semibold border ${
                              darkMode ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300' : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                            }`}>
                              {b.status}
                            </span>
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

        {/* VISTA 3: NUEVA RESERVA */}
        {activeTab === 'new-booking' && (
          <div className={`max-w-2xl p-8 rounded-3xl backdrop-blur-xl border shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/80 border-slate-200'}`}>
            <h2 className="text-xl font-semibold mb-6 tracking-wide">Crear Nueva Reserva y Huésped</h2>
            <form onSubmit={handleCreateBooking} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Nombre Completo del Huésped</label>
                <input 
                  type="text" 
                  required 
                  value={guestName} 
                  onChange={e => setGuestName(e.target.value)} 
                  className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 transition-all text-sm ${
                    darkMode ? 'bg-black/30 border-white/10 focus:border-indigo-400 focus:ring-indigo-500/20 text-white' : 'bg-slate-50 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 text-slate-800'
                  }`}
                  placeholder="Ej. Juan Pérez"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Correo Electrónico</label>
                  <input 
                    type="email" 
                    value={guestEmail} 
                    onChange={e => setGuestEmail(e.target.value)} 
                    className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 transition-all text-sm ${
                      darkMode ? 'bg-black/30 border-white/10 focus:border-indigo-400 focus:ring-indigo-500/20 text-white' : 'bg-slate-50 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 text-slate-800'
                    }`}
                    placeholder="juan@email.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Teléfono</label>
                  <input 
                    type="text" 
                    value={guestPhone} 
                    onChange={e => setGuestPhone(e.target.value)} 
                    className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 transition-all text-sm ${
                      darkMode ? 'bg-black/30 border-white/10 focus:border-indigo-400 focus:ring-indigo-500/20 text-white' : 'bg-slate-50 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 text-slate-800'
                    }`}
                    placeholder="+34 600..."
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Seleccionar Habitación</label>
                <select 
                  required 
                  value={selectedRoomId} 
                  onChange={e => setSelectedRoomId(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 transition-all text-sm ${
                    darkMode ? 'bg-[#0b0f19] border-white/10 focus:border-indigo-400 focus:ring-indigo-500/20 text-white' : 'bg-slate-50 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 text-slate-800'
                  }`}
                >
                  <option value="">-- Seleccione una habitación --</option>
                  {rooms.map(r => (
                    <option key={r.id} value={r.id}>
                      Habitación {r.room_number} ({r.room_type}) - Estado: {r.status}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Fecha de Check-In</label>
                  <input 
                    type="date" 
                    required 
                    value={checkIn} 
                    onChange={e => setCheckIn(e.target.value)} 
                    className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 transition-all text-sm ${
                      darkMode ? 'bg-black/30 border-white/10 focus:border-indigo-400 focus:ring-indigo-500/20 text-white' : 'bg-slate-50 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 text-slate-800'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Fecha de Check-Out</label>
                  <input 
                    type="date" 
                    required 
                    value={checkOut} 
                    onChange={e => setCheckOut(e.target.value)} 
                    className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 transition-all text-sm ${
                      darkMode ? 'bg-black/30 border-white/10 focus:border-indigo-400 focus:ring-indigo-500/20 text-white' : 'bg-slate-50 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 text-slate-800'
                    }`}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Monto Total ($)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  required 
                  value={totalAmount} 
                  onChange={e => setTotalAmount(e.target.value)} 
                  className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 transition-all text-sm ${
                    darkMode ? 'bg-black/30 border-white/10 focus:border-indigo-400 focus:ring-indigo-500/20 text-white' : 'bg-slate-50 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 text-slate-800'
                  }`}
                  placeholder="150.00"
                />
              </div>
              <button 
                type="submit" 
                className="w-full py-3.5 px-4 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-500 hover:to-emerald-400 shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all duration-300 mt-2"
              >
                Registrar Huésped y Confirmar Reserva
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  )
}
