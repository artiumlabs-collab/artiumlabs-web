'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

interface UserData {
  full_name: string
  role: string
  tenant_id: string
}

export default function AdminDashboardPage() {
  const [user, setUser] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)

  // Métricas
  const [stats, setStats] = useState({
    totalRooms: 0,
    occupiedRooms: 0,
    activeOrders: 0,
    pendingEvents: 0,
    todayIncome: 0
  })

  const router = useRouter()

  const loadDashboardMetrics = useCallback(async (tenantId: string) => {
    // 1. Habitaciones totales y ocupadas
    const { data: rooms } = await supabase
      .from('rooms')
      .select('status')
      .eq('tenant_id', tenantId)

    const totalRooms = rooms?.length || 0
    const occupiedRooms = rooms?.filter(r => r.status === 'occupied').length || 0

    // 2. Comandas activas del restaurante
    const { count: activeOrders } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .in('status', ['open', 'in_kitchen', 'ready'])

    // 3. Eventos pendientes o confirmados
    const { count: pendingEvents } = await supabase
      .from('events')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .in('status', ['solicitud', 'cotizado', 'confirmado'])

    // 4. Ingresos registrados
    const { data: txs } = await supabase
      .from('transactions')
      .select('amount, type')
      .eq('tenant_id', tenantId)
      .eq('type', 'income')

    const todayIncome = txs?.reduce((acc, curr) => acc + Number(curr.amount), 0) || 0

    setStats({
      totalRooms,
      occupiedRooms,
      activeOrders: activeOrders || 0,
      pendingEvents: pendingEvents || 0,
      todayIncome
    })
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
      await loadDashboardMetrics(userData.tenant_id)
      setLoading(false)
    }

    init()
  }, [router, loadDashboardMetrics])

  if (loading) {
    return <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">Cargando panel de control...</div>
  }

  return (
    <div className="p-8">
      {/* Cabecera */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">📊 Panel de Control General</h1>
        <p className="text-gray-400 text-sm mt-1">
          Bienvenido al sistema, <strong className="text-white">{user?.full_name}</strong> ({user?.role})
        </p>
      </div>

      {/* Tarjetas de Métricas Rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl">
          <p className="text-sm text-gray-400 font-medium">Ocupación de Habitaciones</p>
          <p className="text-3xl font-bold mt-2 text-indigo-400">
            {stats.occupiedRooms} <span className="text-lg text-gray-400 font-normal">/ {stats.totalRooms}</span>
          </p>
          <p className="text-xs text-gray-500 mt-2">Habitaciones ocupadas actualmente</p>
        </div>

        <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl">
          <p className="text-sm text-gray-400 font-medium">Ingresos Totales (Ingresos)</p>
          <p className="text-3xl font-bold mt-2 text-green-400">Q {stats.todayIncome.toFixed(2)}</p>
          <p className="text-xs text-gray-500 mt-2">Acumulado histórico registrado</p>
        </div>

        <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl">
          <p className="text-sm text-gray-400 font-medium">Comandas en Cocina / Activas</p>
          <p className="text-3xl font-bold mt-2 text-yellow-400">{stats.activeOrders}</p>
          <p className="text-xs text-gray-500 mt-2">Órdenes pendientes de entrega</p>
        </div>

        <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl">
          <p className="text-sm text-gray-400 font-medium">Eventos en Agenda</p>
          <p className="text-3xl font-bold mt-2 text-purple-400">{stats.pendingEvents}</p>
          <p className="text-xs text-gray-500 mt-2">Solicitudes o eventos confirmados</p>
        </div>
      </div>

      {/* Accesos Directos por Módulo */}
      <h2 className="text-xl font-semibold mb-4">Accesos Rápidos a Módulos</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/reception" className="bg-gray-800 border border-gray-700 p-5 rounded-xl hover:bg-gray-750 hover:border-indigo-500 transition block">
          <h3 className="font-bold text-lg mb-1">🏨 Recepción</h3>
          <p className="text-sm text-gray-400">Gestiona check-in, check-out y estados de habitaciones.</p>
        </Link>

        <Link href="/restaurant/orders" className="bg-gray-800 border border-gray-700 p-5 rounded-xl hover:bg-gray-750 hover:border-indigo-500 transition block">
          <h3 className="font-bold text-lg mb-1">🍽️ Restaurante / POS</h3>
          <p className="text-sm text-gray-400">Toma de comandas, mesas y control de cocina (KDS).</p>
        </Link>

        <Link href="/inventory" className="bg-gray-800 border border-gray-700 p-5 rounded-xl hover:bg-gray-750 hover:border-indigo-500 transition block">
          <h3 className="font-bold text-lg mb-1">📦 Inventarios</h3>
          <p className="text-sm text-gray-400">Supervisa stock en almacenes y entradas por compras.</p>
        </Link>

        <Link href="/finance" className="bg-gray-800 border border-gray-700 p-5 rounded-xl hover:bg-gray-750 hover:border-indigo-500 transition block">
          <h3 className="font-bold text-lg mb-1">💰 Finanzas y Caja</h3>
          <p className="text-sm text-gray-400">Apertura de turnos de caja y registro de transacciones.</p>
        </Link>

        <Link href="/events" className="bg-gray-800 border border-gray-700 p-5 rounded-xl hover:bg-gray-750 hover:border-indigo-500 transition block">
          <h3 className="font-bold text-lg mb-1">🎉 Eventos</h3>
          <p className="text-sm text-gray-400">Seguimiento de cotizaciones y salones de eventos.</p>
        </Link>

        <Link href="/activities" className="bg-gray-800 border border-gray-700 p-5 rounded-xl hover:bg-gray-750 hover:border-indigo-500 transition block">
          <h3 className="font-bold text-lg mb-1">🧗 Actividades</h3>
          <p className="text-sm text-gray-400">Reserva de excursiones y tours para huéspedes.</p>
        </Link>
      </div>
    </div>
  )
}
