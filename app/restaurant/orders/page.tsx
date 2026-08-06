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

interface MenuItem {
  id: string
  name: string
  category: string
  price: number
  is_available: boolean
}

interface OrderItem {
  menu_item_id: string
  name: string
  price: number
  quantity: number
}

interface OrderItemDetail {
  id: string
  quantity: number
  menu_items: { name: string } | null
}

interface Order {
  id: string
  order_type: string
  table_number?: string
  customer_name?: string
  status: string
  total_amount: number
  created_at: string
  order_items?: OrderItemDetail[]
  bookings?: { rooms: { room_number: string } } | null
}

export default function RestaurantOrdersPage() {
  const [user, setUser] = useState<UserData | null>(null)
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'list' | 'new'>('list')
  const [darkMode, setDarkMode] = useState(true)

  const [orderType, setOrderType] = useState('dine_in')
  const [tableNumber, setTableNumber] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [selectedItems, setSelectedItems] = useState<OrderItem[]>([])

  const router = useRouter()

  const loadRestaurantData = useCallback(async (tenantId: string) => {
    const { data: menuData } = await supabase
      .from('menu_items')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('is_available', true)

    setMenuItems((menuData as MenuItem[]) || [])

    const { data: ordersData } = await supabase
      .from('orders')
      .select(`
        id, 
        order_type, 
        table_number, 
        customer_name, 
        status, 
        total_amount, 
        created_at,
        order_items(id, quantity, menu_items(name)),
        bookings(rooms(room_number))
      `)
      .eq('tenant_id', tenantId)
      .in('status', ['open', 'in_kitchen', 'ready'])
      .order('created_at', { ascending: true })

    setOrders((ordersData as unknown as Order[]) || [])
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
      await loadRestaurantData(userData.tenant_id)
      setLoading(false)
    }

    init()
  }, [router, loadRestaurantData])

  const addItemToOrder = (item: MenuItem) => {
    const existing = selectedItems.find(i => i.menu_item_id === item.id)
    if (existing) {
      setSelectedItems(selectedItems.map(i => i.menu_item_id === item.id ? { ...i, quantity: i.quantity + 1 } : i))
    } else {
      setSelectedItems([...selectedItems, { menu_item_id: item.id, name: item.name, price: item.price, quantity: 1 }])
    }
  }

  const removeItemFromOrder = (itemId: string) => {
    setSelectedItems(selectedItems.filter(i => i.menu_item_id !== itemId))
  }

  const calculateTotal = () => {
    return selectedItems.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0)
  }

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || selectedItems.length === 0) {
      alert('Agrega al menos un plato a la comanda.')
      return
    }

    try {
      const total = calculateTotal()

      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert({
          tenant_id: user.tenant_id,
          order_type: orderType,
          table_number: tableNumber || null,
          customer_name: customerName || null,
          waiter_id: user.role === 'waiter' ? user.role : null,
          status: 'in_kitchen',
          total_amount: total
        })
        .select()
        .single()

      if (orderError) throw orderError

      const itemsToInsert = selectedItems.map(i => ({
        order_id: orderData.id,
        menu_item_id: i.menu_item_id,
        quantity: i.quantity,
        unit_price: i.price,
        status: 'pending'
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemsToInsert)

      if (itemsError) throw itemsError

      alert('Comanda enviada a cocina con exito.')
      setSelectedItems([])
      setTableNumber('')
      setCustomerName('')
      setActiveTab('list')
      await loadRestaurantData(user.tenant_id)

    } catch (err: unknown) {
      const errorObj = err as Error
      alert('Error al crear la comanda: ' + errorObj.message)
    }
  }

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId)

    if (error) {
      alert('Error al actualizar estado: ' + error.message)
    } else {
      if (user) await loadRestaurantData(user.tenant_id)
    }
  }

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-100 text-slate-800'}`}>
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium tracking-wide">Cargando sistema KDS de cocina...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 p-4 sm:p-8 relative overflow-hidden ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      <div className={`absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[140px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-amber-900/10' : 'bg-amber-300/20'}`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[160px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-emerald-900/10' : 'bg-emerald-300/20'}`} />

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <header className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 rounded-3xl backdrop-blur-2xl border transition-all duration-500 shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/70 border-slate-200/80 shadow-slate-200/50'}`}>
          <div className="flex items-center space-x-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-md ${darkMode ? 'bg-gradient-to-tr from-amber-500 to-emerald-500 text-white' : 'bg-gradient-to-tr from-amber-400 to-emerald-400 text-white'}`}>
              🍳
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Cocina y Comandas (KDS)</h1>
              <p className={`text-xs sm:text-sm mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Usuario: <span className="font-semibold text-amber-500 dark:text-amber-400">{user?.full_name}</span> ({user?.role})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button 
              onClick={() => router.push('/reception')}
              className={`px-4 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition border ${darkMode ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'}`}
            >
              Ir a Recepcion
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
              Cerrar Sesion
            </button>
          </div>
        </header>

        <div className={`flex flex-wrap gap-2 p-1.5 rounded-2xl backdrop-blur-xl border transition-all duration-500 ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-slate-200/60 border-slate-200'}`}>
          <button 
            onClick={() => setActiveTab('list')}
            className={`px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-300 ${
              activeTab === 'list' 
                ? (darkMode ? 'bg-amber-600 text-white shadow-lg shadow-amber-500/25' : 'bg-amber-500 text-white shadow-md shadow-amber-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            🔥 Pantalla de Cocina (KDS)
          </button>
          <button 
            onClick={() => setActiveTab('new')}
            className={`px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-300 ${
              activeTab === 'new' 
                ? (darkMode ? 'bg-amber-600 text-white shadow-lg shadow-amber-500/25' : 'bg-amber-500 text-white shadow-md shadow-amber-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            ➕ Nueva Comanda (POS)
          </button>
        </div>

        {activeTab === 'list' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center px-1">
              <h2 className="text-xl font-bold tracking-wide">Comandas Activas en Cocina</h2>
              <div className="flex items-center gap-2">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                </span>
                <span className={`text-xs font-medium ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>En tiempo real</span>
              </div>
            </div>

            {orders.length === 0 ? (
              <div className={`p-16 rounded-3xl backdrop-blur-xl border text-center ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-white/70 border-slate-200 text-slate-500'}`}>
                <p className="text-lg font-medium">Todo limpio por ahora. No hay comandas pendientes en cocina.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {orders.map((order) => {
                  const isReady = order.status === 'ready'
                  const cardTheme = isReady 
                    ? (darkMode ? 'bg-emerald-950/20 border-emerald-500/40 shadow-emerald-500/10' : 'bg-emerald-50/80 border-emerald-300 shadow-emerald-200/50')
                    : (darkMode ? 'bg-amber-950/20 border-amber-500/40 shadow-amber-500/10' : 'bg-amber-50/80 border-amber-300 shadow-amber-200/50')

                  return (
                    <div key={order.id} className={`p-6 rounded-3xl backdrop-blur-xl border shadow-xl flex flex-col justify-between transition-all duration-300 ${cardTheme}`}>
                      <div>
                        <div className="flex justify-between items-start mb-4 pb-3 border-b border-slate-500/20">
                          <div>
                            <span className={`text-xs px-3 py-1 rounded-xl uppercase font-bold tracking-wider border ${
                              order.order_type === 'dine_in' 
                                ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' 
                                : 'bg-teal-500/10 text-teal-400 border-teal-500/30'
                            }`}>
                              {order.order_type.replace('_', ' ')}
                            </span>
                            {order.table_number && <h3 className="text-3xl font-black mt-2">Mesa #{order.table_number}</h3>}
                            {order.customer_name && <p className={`text-sm font-semibold mt-0.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>Cliente: {order.customer_name}</p>}
                          </div>
                          <div className="text-right">
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${darkMode ? 'bg-black/30 text-amber-300' : 'bg-white/80 text-amber-800 shadow-sm'}`}>
                              {new Date(order.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2.5 my-4">
                          <p className={`text-xs uppercase tracking-wider font-bold ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Platos solicitados:</p>
                          <div className="space-y-2">
                            {order.order_items && order.order_items.length > 0 ? (
                              order.order_items.map((item) => (
                                <div key={item.id} className={`flex items-center justify-between p-3 rounded-2xl border ${darkMode ? 'bg-black/20 border-white/5' : 'bg-white/60 border-slate-200/60'}`}>
                                  <span className="font-bold text-lg text-amber-500 dark:text-amber-400 w-8 text-center bg-amber-500/10 rounded-xl py-0.5">
                                    {item.quantity}x
                                  </span>
                                  <span className="flex-1 ml-3 font-semibold text-base">
                                    {item.menu_items?.name || 'Plato desconocido'}
                                  </span>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs text-gray-400 italic">Sin detalles de platos registrados.</p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 mt-4 border-t border-slate-500/20 flex flex-col gap-2">
                        <div className="flex justify-between items-center mb-1">
                          <span className={`text-xs font-semibold ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Estado:</span>
                          <span className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full ${isReady ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                            {order.status === 'in_kitchen' ? 'En Preparacion' : order.status === 'ready' ? 'Listo' : order.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {order.status === 'in_kitchen' && (
                            <button 
                              onClick={() => updateOrderStatus(order.id, 'ready')} 
                              className="col-span-2 py-3.5 rounded-2xl font-bold text-sm bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all flex items-center justify-center space-x-2"
                            >
                              <span>Marcar como LISTO</span>
                            </button>
                          )}
                          {order.status === 'ready' && (
                            <button 
                              onClick={() => updateOrderStatus(order.id, 'delivered')} 
                              className="col-span-2 py-3.5 rounded-2xl font-bold text-sm bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-400 hover:to-indigo-400 text-white shadow-lg shadow-blue-500/25 active:scale-[0.98] transition-all flex items-center justify-center space-x-2"
                            >
                              <span>Entregar al Cliente</span>
                            </button>
                          )}
                          {order.status === 'open' && (
                            <button 
                              onClick={() => updateOrderStatus(order.id, 'in_kitchen')} 
                              className="col-span-2 py-3.5 rounded-2xl font-bold text-sm bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg active:scale-[0.98] transition-all"
                            >
                              Enviar a Preparacion
                            </button>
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

        {activeTab === 'new' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className={`lg:col-span-2 p-6 rounded-3xl backdrop-blur-xl border shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/80 border-slate-200'}`}>
              <h2 className="text-xl font-bold mb-4 tracking-wide">Seleccionar Platos y Bebidas</h2>
              {menuItems.length === 0 ? (
                <p className="text-slate-400 text-sm">No hay elementos en el menu. Agrega registros en la tabla `menu_items` de Supabase.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {menuItems.map(item => (
                    <div key={item.id} className={`p-4 rounded-2xl border flex justify-between items-center transition-all ${darkMode ? 'bg-black/20 border-white/5 hover:border-amber-500/40' : 'bg-slate-50 border-slate-200 hover:border-amber-400'}`}>
                      <div>
                        <h3 className="font-bold text-sm">{item.name}</h3>
                        <p className="text-xs text-amber-500 dark:text-amber-400 capitalize font-medium">{item.category}</p>
                        <p className="text-sm font-bold text-emerald-500 dark:text-emerald-400 mt-1">${item.price}</p>
                      </div>
                      <button 
                        onClick={() => addItemToOrder(item)}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 shadow-md active:scale-95 transition-all"
                      >
                        + Agregar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`p-6 rounded-3xl backdrop-blur-xl border shadow-xl flex flex-col justify-between ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/80 border-slate-200'}`}>
              <form onSubmit={handleCreateOrder} className="space-y-4">
                <h2 className="text-xl font-bold tracking-wide">Resumen de Comanda</h2>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">Tipo de Orden</label>
                  <select 
                    value={orderType} 
                    onChange={e => setOrderType(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-[#0b0f19] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  >
                    <option value="dine_in">Comer en Mesa (Dine-in)</option>
                    <option value="room_service">Servicio a Habitacion</option>
                    <option value="takeaway">Para Llevar (Takeaway)</option>
                    <option value="event">Evento</option>
                  </select>
                </div>

                {orderType === 'dine_in' && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">Numero de Mesa</label>
                    <input 
                      type="text" 
                      value={tableNumber} 
                      onChange={e => setTableNumber(e.target.value)} 
                      placeholder="Ej. 4"
                      className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">Nombre del Cliente</label>
                  <input 
                    type="text" 
                    value={customerName} 
                    onChange={e => setCustomerName(e.target.value)} 
                    placeholder="Ej. Maria Lopez"
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />
                </div>

                <div className={`border-y py-3 my-3 max-h-48 overflow-y-auto space-y-2 ${darkMode ? 'border-white/10' : 'border-slate-200'}`}>
                  {selectedItems.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-4">No hay platos seleccionados</p>
                  ) : (
                    selectedItems.map(i => (
                      <div key={i.menu_item_id} className="flex justify-between items-center text-sm">
                        <div>
                          <p className="font-semibold">{i.name}</p>
                          <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>${i.price} x {i.quantity}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold">${i.price * i.quantity}</span>
                          <button type="button" onClick={() => removeItemFromOrder(i.menu_item_id)} className="text-rose-400 hover:text-rose-300 text-xs px-2 py-1 bg-rose-500/10 rounded-lg">✕</button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex justify-between items-center text-lg font-bold">
                  <span>Total a Pagar:</span>
                  <span className="text-emerald-500 dark:text-emerald-400">${calculateTotal().toFixed(2)}</span>
                </div>

                <button 
                  type="submit" 
                  className="w-full py-3.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 shadow-lg shadow-amber-500/25 active:scale-[0.98] transition-all"
                >
                  Enviar Comanda a Cocina
                </button>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
