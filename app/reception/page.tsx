'use client'

import { useEffect, useState } from 'react'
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

export default function ReceptionDashboard() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<UserData | null>(null)
  const router = useRouter()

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

      const { data: roomsData, error } = await supabase
        .from('rooms')
        .select('*, room_rates(season_name, price_per_night)')
        .eq('tenant_id', userData.tenant_id)
        .order('room_number', { ascending: true })

      if (error) {
        console.error('Error al cargar habitaciones:', error.message)
      } else {
        setRooms((roomsData as Room[]) || [])
      }

      setLoading(false)
    }

    checkUserAndFetchData()
  }, [router])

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

  if (loading) {
    return (
      <div className="relative min-h-screen bg-[#030712] text-white flex flex-col items-center justify-center overflow-hidden">
        {/* Orbes de luz ambientales */}
        <div className="absolute w-[40vw] h-[40vw] rounded-full bg-blue-600/10 blur-[120px] pointer-events-none animate-pulse" />
        <div className="relative z-10 flex flex-col items-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-emerald-400 p-0.5 shadow-[0_0_20px_rgba(0,242,254,0.3)] animate-spin">
            <div className="w-full h-full bg-[#0b0f19] rounded-[14px]" />
          </div>
          <p className="text-sm font-medium tracking-wider text-cyan-400 uppercase">Cargando LuxuryOS Reception...</p>
        </div>
      </div>
    )
  }

  return (
    <main className="relative min-h-screen bg-[#030712] text-white p-4 sm:p-8 overflow-hidden font-sans">
      {/* Fondo ambiental dinámico */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-br from-blue-600/10 to-cyan-500/5 blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-tl from-emerald-600/10 to-teal-500/5 blur-[160px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        
        {/* Barra Superior / Header estilo GlassOS */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.3)]">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-emerald-400 p-0.5 shadow-[0_0_20px_rgba(0,242,254,0.3)] flex items-center justify-center">
              <div className="w-full h-full bg-[#0b0f19] rounded-[14px] flex items-center justify-center">
                <span className="text-xl">🏨</span>
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">Panel de Recepción</h1>
              <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
                Bienvenido, <span className="text-cyan-400 font-semibold">{user?.full_name}</span> <span className="text-gray-500">({user?.role})</span>
              </p>
            </div>
          </div>

          <button 
            onClick={async () => { await supabase.auth.signOut(); router.push('/login'); }}
            className="px-4 py-2.5 rounded-xl font-medium text-xs sm:text-sm text-red-400 bg-red-500/10 border border-red-500/30 hover:bg-red-500 hover:text-white transition-all duration-300 shadow-[0_0_15px_rgba(239,68,68,0.1)] active:scale-95"
          >
            Cerrar Sesión
          </button>
        </header>

        {/* Sección de Habitaciones */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-semibold tracking-wide text-white/90">Estado de Habitaciones</h2>
            <span className="text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 text-gray-400">
              Total: {rooms.length}
            </span>
          </div>
          
          {rooms.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white/[0.02] backdrop-blur-xl border border-white/10 text-center">
              <p className="text-gray-400 text-sm max-w-md mx-auto">
                No hay habitaciones registradas para este hotel. Agrégalas desde tu base de datos de Supabase en la tabla <code className="text-cyan-400 bg-black/40 px-2 py-0.5 rounded">rooms</code>.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {rooms.map((room) => {
                // Estilos modernos con Azul Eléctrico, Verde Neón y bordes de cristal
                const statusConfig: Record<string, { border: string; bg: string; badge: string; label: string; glow: string }> = {
                  available: {
                    border: 'border-emerald-500/30 hover:border-emerald-400/60',
                    bg: 'bg-gradient-to-b from-emerald-500/[0.07] to-transparent',
                    badge: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
                    label: 'Libre',
                    glow: 'group-hover:shadow-[0_0_25px_rgba(16,185,129,0.15)]'
                  },
                  occupied: {
                    border: 'border-blue-500/30 hover:border-blue-400/60',
                    bg: 'bg-gradient-to-b from-blue-500/[0.07] to-transparent',
                    badge: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
                    label: 'Ocupada',
                    glow: 'group-hover:shadow-[0_0_25px_rgba(59,130,246,0.15)]'
                  },
                  cleaning: {
                    border: 'border-yellow-500/30 hover:border-yellow-400/60',
                    bg: 'bg-gradient-to-b from-yellow-500/[0.07] to-transparent',
                    badge: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
                    label: 'Limpieza',
                    glow: 'group-hover:shadow-[0_0_25px_rgba(234,179,8,0.15)]'
                  },
                  maintenance: {
                    border: 'border-red-500/30 hover:border-red-400/60',
                    bg: 'bg-gradient-to-b from-red-500/[0.07] to-transparent',
                    badge: 'bg-red-500/10 border-red-500/30 text-red-400',
                    label: 'Mantenimiento',
                    glow: 'group-hover:shadow-[0_0_25px_rgba(239,68,68,0.15)]'
                  }
                }

                const currentConfig = statusConfig[room.status] || {
                  border: 'border-white/10 hover:border-white/20',
                  bg: 'bg-white/[0.02]',
                  badge: 'bg-white/10 border-white/20 text-gray-300',
                  label: room.status,
                  glow: ''
                }

                return (
                  <div 
                    key={room.id} 
                    className={`group relative p-5 rounded-2xl backdrop-blur-xl border ${currentConfig.border} ${currentConfig.bg} ${currentConfig.glow} transition-all duration-300 flex flex-col justify-between`}
                  >
                    <div>
                      {/* Cabecera de la tarjeta de habitación */}
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <span className="text-xs text-gray-400 uppercase tracking-wider block font-medium">Habitación</span>
                          <span className="text-2xl font-bold tracking-tight text-white">{room.room_number}</span>
                        </div>
                        <span className={`text-[10px] px-2.5 py-1 rounded-lg uppercase font-semibold border ${currentConfig.badge}`}>
                          {room.room_type}
                        </span>
                      </div>
                      
                      {/* Estado actual */}
                      <div className="flex items-center space-x-2 mb-3">
                        <span className={`w-2 h-2 rounded-full ${room.status === 'available' ? 'bg-emerald-400' : room.status === 'occupied' ? 'bg-blue-400' : room.status === 'cleaning' ? 'bg-yellow-400' : 'bg-red-400'}`} />
                        <p className="text-xs text-gray-300">
                          Estado: <strong className="text-white capitalize">{currentConfig.label}</strong>
                        </p>
                      </div>

                      {/* Tarifa */}
                      {room.room_rates && (
                        <div className="mb-4 p-2.5 rounded-xl bg-black/20 border border-white/5">
                          <p className="text-[11px] text-gray-400">Tarifa actual:</p>
                          <p className="text-xs font-semibold text-cyan-300">
                            ${room.room_rates.price_per_night} <span className="text-gray-400 font-normal">({room.room_rates.season_name})</span>
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Botones de acción rápida */}
                    <div className="grid grid-cols-2 gap-1.5 pt-3 border-t border-white/10">
                      <button 
                        onClick={() => updateRoomStatus(room.id, 'available')} 
                        className="text-[11px] font-medium py-1.5 px-2 rounded-lg bg-white/5 hover:bg-emerald-500 hover:text-white border border-white/10 hover:border-emerald-400 transition-all text-gray-300"
                      >
                        Libre
                      </button>
                      <button 
                        onClick={() => updateRoomStatus(room.id, 'occupied')} 
                        className="text-[11px] font-medium py-1.5 px-2 rounded-lg bg-white/5 hover:bg-blue-500 hover:text-white border border-white/10 hover:border-blue-400 transition-all text-gray-300"
                      >
                        Ocupada
                      </button>
                      <button 
                        onClick={() => updateRoomStatus(room.id, 'cleaning')} 
                        className="text-[11px] font-medium py-1.5 px-2 rounded-lg bg-white/5 hover:bg-yellow-500 hover:text-white border border-white/10 hover:border-yellow-400 transition-all text-gray-300"
                      >
                        Limpieza
                      </button>
                      <button 
                        onClick={() => updateRoomStatus(room.id, 'maintenance')} 
                        className="text-[11px] font-medium py-1.5 px-2 rounded-lg bg-white/5 hover:bg-red-500 hover:text-white border border-white/10 hover:border-red-400 transition-all text-gray-300"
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
      </div>
    </main>
  )
}
