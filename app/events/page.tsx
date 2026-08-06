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
  role: string
  tenant_id: string
}

interface EventItem {
  id: string
  client_name: string
  client_phone?: string
  client_email?: string
  event_title: string
  event_date: string
  status: string
  total_amount: number
  created_at: string
}

export default function EventsDashboardPage() {
  const [user, setUser] = useState<UserData | null>(null)
  const [events, setEvents] = useState<EventItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'list' | 'new'>('list')
  const [darkMode, setDarkMode] = useState(true)

  // Estados para el formulario de nuevo evento
  const [clientName, setClientName] = useState('')
  const [clientNit, setClientNit] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [clientEmail, setClientEmail] = useState('')
  const [eventTitle, setEventTitle] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [totalAmount, setTotalAmount] = useState('')

  const router = useRouter()

  const loadEventsData = useCallback(async (tenantId: string) => {
    const { data: eventsData } = await supabase
      .from('events')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('event_date', { ascending: true })

    setEvents((eventsData as EventItem[]) || [])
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
      await loadEventsData(userData.tenant_id)
      setLoading(false)
    }

    init()
  }, [router, loadEventsData])

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    const amount = parseFloat(totalAmount)
    if (isNaN(amount)) {
      alert('Ingresa un monto total válido.')
      return
    }

    try {
      const { error } = await supabase
        .from('events')
        .insert({
          tenant_id: user.tenant_id,
          client_name: clientName,
          client_nit: clientNit || null,
          client_phone: clientPhone || null,
          client_email: clientEmail || null,
          event_title: eventTitle,
          event_date: new Date(eventDate).toISOString(),
          status: 'solicitud',
          total_amount: amount,
          assigned_coordinator_id: user.id
        })

      if (error) throw error

      alert('¡Solicitud de evento registrada con éxito!')
      setClientName('')
      setClientNit('')
      setClientPhone('')
      setClientEmail('')
      setEventTitle('')
      setEventDate('')
      setTotalAmount('')
      setActiveTab('list')
      await loadEventsData(user.tenant_id)

    } catch (err: unknown) {
      const errorObj = err as Error
      alert('Error al registrar evento: ' + errorObj.message)
    }
  }

  const updateEventStatus = async (eventId: string, newStatus: string) => {
    const { error } = await supabase
      .from('events')
      .update({ status: newStatus })
      .eq('id', eventId)

    if (error) {
      alert('Error al actualizar estado: ' + error.message)
    } else {
      if (user) await loadEventsData(user.tenant_id)
    }
  }

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-100 text-slate-800'}`}>
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-purple-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium tracking-wide">Cargando módulo de eventos...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 p-4 sm:p-8 relative overflow-hidden ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Fondo Ambiental Dinámico de Lujo */}
      <div className={`absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[140px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-purple-900/10' : 'bg-purple-300/30'}`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[160px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-blue-900/10' : 'bg-blue-300/20'}`} />

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        
        {/* Cabecera / Header Glassmorphism */}
        <header className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 rounded-3xl backdrop-blur-2xl border transition-all duration-500 shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/70 border-slate-200/80 shadow-slate-200/50'}`}>
          <div className="flex items-center space-x-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-md ${darkMode ? 'bg-gradient-to-tr from-purple-600 to-blue-500 text-white' : 'bg-gradient-to-tr from-purple-500 to-blue-400 text-white'}`}>
              🎉
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Gestión de Eventos y Salones</h1>
              <p className={`text-xs sm:text-sm mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Control de cotizaciones, planificaciones y ejecución de eventos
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
            onClick={() => setActiveTab('list')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'list' 
                ? (darkMode ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25' : 'bg-purple-500 text-white shadow-md shadow-purple-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            📋 Listado de Eventos
          </button>
          <button 
            onClick={() => setActiveTab('new')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'new' 
                ? (darkMode ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25' : 'bg-purple-500 text-white shadow-md shadow-purple-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            ➕ Registrar Nueva Solicitud
          </button>
        </div>

        {/* VISTA 1: LISTADO DE EVENTOS */}
        {activeTab === 'list' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold tracking-wide">Agenda y Estado de Eventos</h2>
            {events.length === 0 ? (
              <div className={`p-8 rounded-3xl backdrop-blur-xl border text-center ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-white/70 border-slate-200 text-slate-500'}`}>
                No hay eventos registrados en la agenda. Crea una nueva solicitud.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {events.map((ev) => {
                  const statusStyles: Record<string, { badge: string; text: string }> = {
                    solicitud: { 
                      badge: darkMode ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-100 border-amber-200 text-amber-800', 
                      text: 'text-amber-500' 
                    },
                    cotizado: { 
                      badge: darkMode ? 'bg-blue-500/10 border-blue-500/30 text-blue-300' : 'bg-blue-100 border-blue-200 text-blue-800', 
                      text: 'text-blue-500' 
                    },
                    confirmado: { 
                      badge: darkMode ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-emerald-100 border-emerald-200 text-emerald-800', 
                      text: 'text-emerald-500' 
                    },
                    en_ejecucion: { 
                      badge: darkMode ? 'bg-purple-500/10 border-purple-500/30 text-purple-300' : 'bg-purple-100 border-purple-200 text-purple-800', 
                      text: 'text-purple-500' 
                    },
                    finalizado: { 
                      badge: darkMode ? 'bg-white/10 border-white/20 text-slate-300' : 'bg-slate-200 border-slate-300 text-slate-700', 
                      text: 'text-slate-400' 
                    },
                    cancelado: { 
                      badge: darkMode ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' : 'bg-rose-100 border-rose-200 text-rose-800', 
                      text: 'text-rose-500' 
                    }
                  }

                  const currentStyle = statusStyles[ev.status] || { 
                    badge: darkMode ? 'bg-white/10 border-white/20 text-slate-300' : 'bg-slate-200 border-slate-300 text-slate-700', 
                    text: 'text-slate-400' 
                  }

                  return (
                    <div key={ev.id} className={`p-6 rounded-3xl backdrop-blur-xl border transition-all duration-300 shadow-sm flex flex-col justify-between ${darkMode ? 'bg-white/[0.03] border-white/10 hover:border-purple-500/40' : 'bg-white/80 border-slate-200 hover:border-purple-300'}`}>
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <span className={`text-[10px] px-2.5 py-1 rounded-lg uppercase font-semibold border ${currentStyle.badge}`}>
                            {ev.status}
                          </span>
                          <span className={`text-xs font-medium ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            {new Date(ev.event_date).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold mb-1">{ev.event_title}</h3>
                        <p className={`text-xs mb-3 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                          Cliente: <strong className={darkMode ? 'text-white' : 'text-slate-900'}>{ev.client_name}</strong>
                        </p>
                        {ev.client_phone && <p className={`text-xs mb-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Teléfono: {ev.client_phone}</p>}
                      </div>

                      <div className={`mt-5 pt-3 border-t flex flex-col gap-3 ${darkMode ? 'border-white/10' : 'border-slate-200'}`}>
                        <div className="flex justify-between items-center text-xs">
                          <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>Total Cotizado:</span>
                          <span className="font-bold text-emerald-500 dark:text-emerald-400 text-sm">Q {ev.total_amount}</span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {ev.status === 'solicitud' && (
                            <button onClick={() => updateEventStatus(ev.id, 'cotizado')} className={`text-[11px] font-medium py-1 px-2.5 rounded-xl border transition ${darkMode ? 'bg-white/5 border-white/10 text-blue-300 hover:bg-blue-500/20' : 'bg-slate-100 border-slate-200 text-blue-700 hover:bg-blue-100'}`}>Cotizar</button>
                          )}
                          {ev.status === 'cotizado' && (
                            <button onClick={() => updateEventStatus(ev.id, 'confirmado')} className={`text-[11px] font-medium py-1 px-2.5 rounded-xl border transition ${darkMode ? 'bg-white/5 border-white/10 text-emerald-300 hover:bg-emerald-500/20' : 'bg-slate-100 border-slate-200 text-emerald-700 hover:bg-emerald-100'}`}>Confirmar</button>
                          )}
                          {ev.status === 'confirmado' && (
                            <button onClick={() => updateEventStatus(ev.id, 'en_ejecucion')} className={`text-[11px] font-medium py-1 px-2.5 rounded-xl border transition ${darkMode ? 'bg-white/5 border-white/10 text-purple-300 hover:bg-purple-500/20' : 'bg-slate-100 border-slate-200 text-purple-700 hover:bg-purple-100'}`}>Ejecutar</button>
                          )}
                          {ev.status === 'en_ejecucion' && (
                            <button onClick={() => updateEventStatus(ev.id, 'finalizado')} className={`text-[11px] font-medium py-1 px-2.5 rounded-xl border transition ${darkMode ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/20' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'}`}>Finalizar</button>
                          )}
                          {ev.status !== 'cancelado' && ev.status !== 'finalizado' && (
                            <button onClick={() => updateEventStatus(ev.id, 'cancelado')} className={`text-[11px] font-medium py-1 px-2.5 rounded-xl border transition ${darkMode ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20' : 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'}`}>Cancelar</button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* VISTA 2: NUEVA SOLICITUD DE EVENTO */}
        {activeTab === 'new' && (
          <div className={`max-w-2xl p-8 rounded-3xl backdrop-blur-xl border shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/80 border-slate-200'}`}>
            <h2 className="text-xl font-semibold mb-6 tracking-wide">Registrar Solicitud de Evento</h2>
            <form onSubmit={handleCreateEvent} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Título del Evento</label>
                <input 
                  type="text" 
                  required 
                  value={eventTitle} 
                  onChange={e => setEventTitle(e.target.value)} 
                  placeholder="Ej. Boda Civil Familia Gómez / Conferencia Anual"
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Nombre del Cliente / Empresa</label>
                  <input 
                    type="text" 
                    required 
                    value={clientName} 
                    onChange={e => setClientName(e.target.value)} 
                    placeholder="Ej. Juan Gómez"
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">NIT / Cédula</label>
                  <input 
                    type="text" 
                    value={clientNit} 
                    onChange={e => setClientNit(e.target.value)} 
                    placeholder="Ej. 1234567-8"
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Teléfono</label>
                  <input 
                    type="text" 
                    value={clientPhone} 
                    onChange={e => setClientPhone(e.target.value)} 
                    placeholder="Ej. +502 5555-5555"
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Correo Electrónico</label>
                  <input 
                    type="email" 
                    value={clientEmail} 
                    onChange={e => setClientEmail(e.target.value)} 
                    placeholder="cliente@correo.com"
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Fecha y Hora del Evento</label>
                  <input 
                    type="datetime-local" 
                    required 
                    value={eventDate} 
                    onChange={e => setEventDate(e.target.value)} 
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Monto Total Estimado (Q)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    required 
                    value={totalAmount} 
                    onChange={e => setTotalAmount(e.target.value)} 
                    placeholder="5000.00"
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />
                </div>
              </div>

              <button 
                type="submit" 
                className="w-full py-3.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 active:scale-[0.98] transition-all"
              >
                Registrar Solicitud de Evento 📅
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  )
}
