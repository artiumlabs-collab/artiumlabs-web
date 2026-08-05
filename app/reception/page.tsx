'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export default function ReceptionDashboard() {
  const [rooms, setRooms] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    async function checkUserAndFetchData() {
      // 1. Verificar si hay una sesión activa
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        router.push('/login')
        return
      }

      // 2. Obtener datos del usuario (para conocer su tenant_id)
      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single()

      if (!userData) {
        router.push('/login')
        return
      }

      setUser(userData)

      // 3. Cargar las habitaciones de este tenant
      const { data: roomsData, error } = await supabase
        .from('rooms')
        .select('*, room_rates(season_name, price_per_night)')
        .eq('tenant_id', userData.tenant_id)
        .order('room_number', { ascending: true })

      if (error) {
        console.error('Error al cargar habitaciones:', error.message)
      } else {
        setRooms(roomsData || [])
      }

      setLoading(false)
    }

    checkUserAndFetchData()
  }, [router])

  // Función para cambiar el estado de una habitación de forma rápida
  const updateRoomStatus = async (roomId: string, newStatus: string) => {
    const { error } = await supabase
      .from('rooms')
      .update({ status: newStatus })
      .eq('id', roomId)

    if (error) {
      alert('Error al actualizar estado: ' + error.message)
    } else {
      // Actualizar localmente la lista
      setRooms(rooms.map(room => room.id === roomId ? { ...room, status: newStatus } : room))
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#030712] text-white flex flex-col items-center justify-center space-y-4">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-blue-500/20 animate-ping"></div>
          <div className="absolute inset-0 rounded-full border-2 border-t-cyan-400 border-r-transparent border-b-emerald-400 border-l-transparent animate-spin"></div>
        </div>
        <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold animate-pulse">
          Cargando panel de recepción...
        </p>
      </div>
    )
  }

  return (
    <main className="relative min-h-screen bg-[#030712] text-white p-6 sm:p-10 overflow-hidden font-sans">
      {/* Fondo Ambiental Dinámico con destellos de Luz Azul y Verde */}
      <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] rounded-full bg-gradient-to-br from-blue-600/10 to-cyan-500/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] rounded-full bg-gradient-to-tl from-emerald-600/10 to-teal-500/5 blur-[140px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto">
        {/* Cabecera Estilo LuxuryOS */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10 pb-6 border-b border-white/10 backdrop-blur-md">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-cyan-400 text-xs font-medium uppercase tracking-wider mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
              <span>LuxuryOS &bull; Módulo Recepción</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white flex items-center gap-3">
              <span>🏨</span> Panel de Recepción
            </h1>
            <p className="text-gray-400 text-sm">
              Bienvenido, <span className="text-white font-medium">{user?.full_name}</span> 
              <span className="text-cyan-400 ml-2">({user?.role})</span>
            </p>
          </div>

          <button 
            onClick={async () => { await supabase.auth.signOut(); router.push('/login'); }}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wider uppercase bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 hover:text-red-300 transition-all duration-300 shadow-[0_0_15px_rgba(239,68,68,0.1)] flex items-center space-x-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span>Cerrar Sesión</span>
          </button>
        </div>

        {/* Sección de Habitaciones */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <span className="w-2 h-5 bg-gradient-to-b from-blue-400 to-emerald-400 rounded-full"></span>
            Estado de Habitaciones
          </h2>
          <span className="text-xs text-gray-400 font-medium px-3 py-1 rounded-lg bg-white/[0.03] border border-white/10">
            Total Registradas: <strong className="text-white">{rooms.length}</strong>
          </span>
        </div>
        
        {rooms.length === 0 ? (
          <div className="bg-white/[0.02] backdrop-blur-xl border border-white/10 p-10 rounded-3xl text-center text-gray-400 max-w-xl mx-auto shadow-xl">
            <svg className="w-12 h-12 text-gray-500 mx-auto mb-4" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <p className="text-sm font-medium text-gray-300 mb-1">No hay habitaciones registradas</p>
            <p className="text-xs text-gray-500">Agrégalas desde tu base de datos de Supabase en la tabla <code className="text-cyan-400 bg-black/40 px-1.5 py-0.5 rounded">rooms</code>.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {rooms.map((room) => {
              // Estilos de estado mejorados con matices de azul eléctrico, verde neón, ámbar y rojo de alta gama
              const statusColors: any = {
                available: 'bg-emerald-500/[0.07] border-emerald-500/30 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.05)]',
                occupied: 'bg-blue-500/[0.07] border-blue-500/30 text-blue-300 shadow-[0_0_20px_rgba(59,130,246,0.05)]',
                cleaning: 'bg-amber-500/[0.07] border-amber-500/30 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.05)]',
                maintenance: 'bg-red-500/[0.07] border-red-500/30 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.05)]',
              }

              // Badges personalizados por estado
              const badgeColors: any = {
                available: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
                occupied: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
                cleaning: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
                maintenance: 'bg-red-500/20 text-red-300 border-red-500/30',
              }

              return (
                <div 
                  key={room.id} 
                  className={`p-5 rounded-2xl border backdrop-blur-xl transition-all duration-300 hover:scale-[1.02] flex flex-col justify-between ${statusColors[room.status] || 'bg-white/[0.03] border-white/10 text-gray-300'}`}
                >
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-xl font-bold tracking-tight text-white">
                        Hab. {room.room_number}
                      </span>
                      <span className={`text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider font-semibold border ${badgeColors[room.status] || 'bg-white/10 border-white/20 text-white'}`}>
                        {room.room_type}
                      </span>
                    </div>
                    
                    <div className="text-xs text-gray-300 mb-3 flex items-center space-x-1.5">
                      <span className="text-gray-400">Estado:</span>
                      <span className="font-semibold uppercase tracking-wide text-white bg-black/30 px-2 py-0.5 rounded border border-white/5">
                        {room.status}
                      </span>
                    </div>

                    {room.room_rates && (
                      <div className="text-xs text-cyan-300/90 bg-cyan-950/20 border border-cyan-500/20 p-2.5 rounded-xl mb-4 flex items-center justify-between">
                        <span className="text-gray-400">Tarifa:</span>
                        <span className="font-semibold text-white">
                          ${room.room_rates.price_per_night} <span className="text-[10px] text-cyan-400 font-normal">({room.room_rates.season_name})</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Botones de acción rápida para cambiar estado */}
                  <div className="grid grid-cols-2 gap-1.5 pt-3 border-t border-white/10 mt-2">
                    <button 
                      onClick={() => updateRoomStatus(room.id, 'available')} 
                      className="text-[11px] font-medium py-1.5 px-2 rounded-lg bg-white/[0.04] hover:bg-emerald-500 hover:text-white border border-white/10 hover:border-emerald-400 transition-all duration-200 text-gray-300 text-center"
                    >
                      Libre
                    </button>
                    <button 
                      onClick={() => updateRoomStatus(room.id, 'occupied')} 
                      className="text-[11px] font-medium py-1.5 px-2 rounded-lg bg-white/[0.04] hover:bg-blue-600 hover:text-white border border-white/10 hover:border-blue-400 transition-all duration-200 text-gray-300 text-center"
                    >
                      Ocupada
                    </button>
                    <button 
                      onClick={() => updateRoomStatus(room.id, 'cleaning')} 
                      className="text-[11px] font-medium py-1.5 px-2 rounded-lg bg-white/[0.04] hover:bg-amber-500 hover:text-white border border-white/10 hover:border-amber-400 transition-all duration-200 text-gray-300 text-center"
                    >
                      Limpieza
                    </button>
                    <button 
                      onClick={() => updateRoomStatus(room.id, 'maintenance')} 
                      className="text-[11px] font-medium py-1.5 px-2 rounded-lg bg-white/[0.04] hover:bg-red-600 hover:text-white border border-white/10 hover:border-red-400 transition-all duration-200 text-gray-300 text-center"
                    >
                      Mantenimiento
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
