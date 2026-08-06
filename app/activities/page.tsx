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

interface Activity {
  id: string
  title: string
  description?: string
  price: number
  max_capacity: number
  schedule_info?: string
}

interface ActivityReservation {
  id: string
  reservation_date: string
  participants_count: number
  status: string
  activities: { title: string; price: number } | null
  bookings: { guests: { full_name: string } | null; rooms: { room_number: string } | null } | null
}

interface BookingOption {
  id: string
  guests: { full_name: string } | null
  rooms: { room_number: string } | null
}

export default function ActivitiesDashboardPage() {
  const [user, setUser] = useState<UserData | null>(null)
  const [activities, setActivities] = useState<Activity[]>([])
  const [reservations, setReservations] = useState<ActivityReservation[]>([])
  const [bookings, setBookings] = useState<BookingOption[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'catalog' | 'reservations' | 'new-res'>('catalog')
  const [darkMode, setDarkMode] = useState(true)

  // Estados para reservar una actividad
  const [selectedActivityId, setSelectedActivityId] = useState('')
  const [selectedBookingId, setSelectedBookingId] = useState('')
  const [reservationDate, setReservationDate] = useState('')
  const [participantsCount, setParticipantsCount] = useState('')

  const router = useRouter()

  const loadData = useCallback(async (tenantId: string) => {
    const { data: actData } = await supabase
      .from('activities')
      .select('*')
      .eq('tenant_id', tenantId)

    setActivities((actData as Activity[]) || [])

    const { data: resData } = await supabase
      .from('activity_reservations')
      .select('id, reservation_date, participants_count, status, activities(title, price), bookings(guests(full_name), rooms(room_number))')
      .eq('tenant_id', tenantId)
      .order('reservation_date', { ascending: true })

    setReservations((resData as unknown as ActivityReservation[]) || [])

    const { data: bookData } = await supabase
      .from('bookings')
      .select('id, guests(full_name), rooms(room_number)')
      .eq('tenant_id', tenantId)
      .in('status', ['confirmed', 'checked_in'])

    setBookings((bookData as unknown as BookingOption[]) || [])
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
      await loadData(userData.tenant_id)
      setLoading(false)
    }

    init()
  }, [router, loadData])

  const handleReservationSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    const count = parseInt(participantsCount, 10)
    if (isNaN(count) || count <= 0) {
      alert('Ingresa un número válido de participantes.')
      return
    }

    try {
      const { error } = await supabase
        .from('activity_reservations')
        .insert({
          tenant_id: user.tenant_id,
          activity_id: selectedActivityId,
          booking_id: selectedBookingId,
          reservation_date: new Date(reservationDate).toISOString(),
          participants_count: count,
          status: 'scheduled'
        })

      if (error) throw error

      alert('¡Actividad reservada con éxito para el huésped!')
      setSelectedActivityId('')
      setSelectedBookingId('')
      setReservationDate('')
      setParticipantsCount('')
      setActiveTab('reservations')
      await loadData(user.tenant_id)

    } catch (err: unknown) {
      const errorObj = err as Error
      alert('Error al reservar actividad: ' + errorObj.message)
    }
  }

  const updateReservationStatus = async (resId: string, newStatus: string) => {
    const { error } = await supabase
      .from('activity_reservations')
      .update({ status: newStatus })
      .eq('id', resId)

    if (error) {
      alert('Error al actualizar estado: ' + error.message)
    } else {
      if (user) await loadData(user.tenant_id)
    }
  }

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-100 text-slate-800'}`}>
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium tracking-wide">Cargando módulo de actividades y tours...</p>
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
              🧗
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Actividades y Tours</h1>
              <p className={`text-xs sm:text-sm mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Gestión de experiencias, excursiones y reservas recreativas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button 
              onClick={() => router.push('/reception')}
              className={`px-4 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition border ${darkMode ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'}`}
            >
              Ir a Recepción
            </button>
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2.5 rounded-xl border transition-all duration-300 flex items-center justify-center ${darkMode ? 'bg-white/5 border-white/10 text-yellow-300 hover:bg-white/10' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'}`}
              title="Cambiar modo claro/oscuro"
            >
              {darkMode ? '☀️' : '🌙'}
            </button>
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

        {/* Pestañas de Navegación Estilo Glass */}
        <div className={`flex flex-wrap gap-2 p-1.5 rounded-2xl backdrop-blur-xl border transition-all duration-500 ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-slate-200/60 border-slate-200'}`}>
          <button 
            onClick={() => setActiveTab('catalog')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'catalog' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            🏞️ Catálogo de Actividades
          </button>
          <button 
            onClick={() => setActiveTab('reservations')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'reservations' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            📅 Reservas de Tours
          </button>
          <button 
            onClick={() => setActiveTab('new-res')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'new-res' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            ➕ Agendar Actividad a Huésped
          </button>
        </div>

        {/* VISTA 1: CATÁLOGO DE ACTIVIDADES */}
        {activeTab === 'catalog' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold tracking-wide">Experiencias y Excursiones Disponibles</h2>
            {activities.length === 0 ? (
              <div className={`p-8 rounded-3xl backdrop-blur-xl border text-center ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-white/70 border-slate-200 text-slate-500'}`}>
                No hay actividades registradas. Agrégalas en la tabla `activities` de Supabase.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {activities.map((act) => (
                  <div key={act.id} className={`p-6 rounded-3xl backdrop-blur-xl border transition-all duration-300 shadow-sm flex flex-col justify-between ${darkMode ? 'bg-white/[0.03] border-white/10 hover:border-indigo-500/40' : 'bg-white/80 border-slate-200 hover:border-indigo-300'}`}>
                    <div>
                      <h3 className="text-xl font-bold mb-2">{act.title}</h3>
                      <p className={`text-sm mb-4 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>{act.description || 'Sin descripción detallada.'}</p>
                      {act.schedule_info && (
                        <p className={`text-xs p-3 rounded-xl mb-4 border ${darkMode ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300' : 'bg-indigo-50 border-indigo-200 text-indigo-800'}`}>
                          🕒 {act.schedule_info}
                        </p>
                      )}
                    </div>
                    <div className={`pt-4 border-t flex justify-between items-center text-sm ${darkMode ? 'border-white/10' : 'border-slate-200'}`}>
                      <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>Capacidad máx: <strong className={darkMode ? 'text-white' : 'text-slate-900'}>{act.max_capacity} pers.</strong></span>
                      <span className="text-lg font-bold text-emerald-500 dark:text-emerald-400">Q {act.price}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VISTA 2: LISTA DE RESERVAS DE TOURS */}
        {activeTab === 'reservations' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold tracking-wide">Historial de Reservas de Actividades</h2>
            {reservations.length === 0 ? (
              <div className={`p-8 rounded-3xl backdrop-blur-xl border text-center ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-white/70 border-slate-200 text-slate-500'}`}>
                No hay reservas de actividades registradas todavía.
              </div>
            ) : (
              <div className={`rounded-3xl overflow-hidden backdrop-blur-xl border shadow-sm ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white/80 border-slate-200'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-xs uppercase tracking-wider font-semibold ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-slate-100/80 border-slate-200 text-slate-600'}`}>
                        <th className="p-4">Actividad</th>
                        <th className="p-4">Huésped (Habitación)</th>
                        <th className="p-4">Fecha Programada</th>
                        <th className="p-4">Participantes</th>
                        <th className="p-4">Estado</th>
                        <th className="p-4">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/40 dark:divide-white/5 text-sm">
                      {reservations.map((res) => {
                        const statusStyles: Record<string, { badge: string }> = {
                          scheduled: { badge: darkMode ? 'bg-blue-500/10 border-blue-500/20 text-blue-300' : 'bg-blue-100 border-blue-200 text-blue-800' },
                          completed: { badge: darkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : 'bg-emerald-100 border-emerald-200 text-emerald-800' },
                          cancelled: { badge: darkMode ? 'bg-rose-500/10 border-rose-500/20 text-rose-300' : 'bg-rose-100 border-rose-200 text-rose-800' }
                        }
                        const currentBadge = statusStyles[res.status]?.badge || (darkMode ? 'bg-white/10 border-white/20 text-slate-300' : 'bg-slate-200 border-slate-300 text-slate-700')

                        return (
                          <tr key={res.id} className={`transition-colors ${darkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50'}`}>
                            <td className="p-4 font-bold">{res.activities?.title || 'Actividad N/A'}</td>
                            <td className="p-4 font-medium text-indigo-400">
                              {res.bookings?.guests?.full_name || 'Huésped'} (Hab. {res.bookings?.rooms?.room_number || 'N/A'})
                            </td>
                            <td className={`p-4 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>{new Date(res.reservation_date).toLocaleString()}</td>
                            <td className="p-4 font-semibold">{res.participants_count} personas</td>
                            <td className="p-4">
                              <span className={`px-2.5 py-1 rounded-lg text-xs uppercase font-semibold border ${currentBadge}`}>
                                {res.status}
                              </span>
                            </td>
                            <td className="p-4">
                              <div className="flex gap-1.5">
                                {res.status === 'scheduled' && (
                                  <button onClick={() => updateReservationStatus(res.id, 'completed')} className={`text-[11px] font-medium py-1 px-2.5 rounded-xl border transition ${darkMode ? 'bg-white/5 border-white/10 text-emerald-300 hover:bg-emerald-500/20' : 'bg-slate-100 border-slate-200 text-emerald-700 hover:bg-emerald-100'}`}>Completar</button>
                                )}
                                {res.status !== 'cancelled' && res.status !== 'completed' && (
                                  <button onClick={() => updateReservationStatus(res.id, 'cancelled')} className={`text-[11px] font-medium py-1 px-2.5 rounded-xl border transition ${darkMode ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20' : 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'}`}>Cancelar</button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VISTA 3: NUEVA RESERVA DE ACTIVIDAD */}
        {activeTab === 'new-res' && (
          <div className={`max-w-2xl p-8 rounded-3xl backdrop-blur-xl border shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/80 border-slate-200'}`}>
            <h2 className="text-xl font-semibold mb-6 tracking-wide">Agendar Actividad a Huésped</h2>
            <form onSubmit={handleReservationSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Seleccionar Actividad / Tour</label>
                <select 
                  required 
                  value={selectedActivityId} 
                  onChange={e => setSelectedActivityId(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-[#0b0f19] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                >
                  <option value="">-- Selecciona una actividad --</option>
                  {activities.map(a => (
                    <option key={a.id} value={a.id}>{a.title} (Q {a.price} - máx. {a.max_capacity} pers.)</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Seleccionar Reserva de Hotel (Huésped)</label>
                <select 
                  required 
                  value={selectedBookingId} 
                  onChange={e => setSelectedBookingId(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-[#0b0f19] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                >
                  <option value="">-- Selecciona una reserva activa --</option>
                  {bookings.map(b => (
                    <option key={b.id} value={b.id}>
                      Huésped: {b.guests?.full_name || 'Sin nombre'} - Habitación #{b.rooms?.room_number || 'N/A'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Fecha y Hora Programada</label>
                  <input 
                    type="datetime-local" 
                    required 
                    value={reservationDate} 
                    onChange={e => setReservationDate(e.target.value)} 
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Número de Participantes</label>
                  <input 
                    type="number" 
                    min="1" 
                    required 
                    value={participantsCount} 
                    onChange={e => setParticipantsCount(e.target.value)} 
                    placeholder="Ej. 2"
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />
                </div>
              </div>

              <button 
                type="submit" 
                className="w-full py-3.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-500 hover:to-emerald-400 shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all"
              >
                Confirmar Reserva de Tour 🧗
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  )
}
