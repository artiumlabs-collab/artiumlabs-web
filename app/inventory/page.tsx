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

interface Warehouse {
  id: string
  name: string
  department_type: string
  location_description?: string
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
  id: string
  quantity: number
  warehouses: { name: string; department_type: string } | null
  inventory_items: { name: string; category: string; unit: string; average_cost: number } | null
}

export default function InventoryDashboardPage() {
  const [user, setUser] = useState<UserData | null>(null)
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [stocks, setStocks] = useState<WarehouseStock[]>([])
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'stocks' | 'items' | 'movement'>('stocks')
  const [darkMode, setDarkMode] = useState(true)

  // Estados para registrar un movimiento rápido de inventario
  const [selectedWarehouse, setSelectedWarehouse] = useState('')
  const [selectedItem, setSelectedItem] = useState('')
  const [movementType, setMovementType] = useState('purchase_in')
  const [quantity, setQuantity] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [notes, setNotes] = useState('')

  const router = useRouter()

  const loadInventoryData = useCallback(async (tenantId: string) => {
    // 1. Cargar Almacenes
    const { data: whData } = await supabase
      .from('warehouses')
      .select('*')
      .eq('tenant_id', tenantId)

    setWarehouses((whData as Warehouse[]) || [])

    // 2. Cargar Catálogo de ítems
    const { data: itemsData } = await supabase
      .from('inventory_items')
      .select('*')
      .eq('tenant_id', tenantId)

    setItems((itemsData as InventoryItem[]) || [])

    // 3. Cargar Stock actual por almacén
    const { data: stockData } = await supabase
      .from('warehouse_stocks')
      .select('id, quantity, warehouses(name, department_type), inventory_items(name, category, unit, average_cost)')
      .eq('tenant_id', tenantId)

    setStocks((stockData as unknown as WarehouseStock[]) || [])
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
      await loadInventoryData(userData.tenant_id)
      setLoading(false)
    }

    init()
  }, [router, loadInventoryData])

  const sessionUserId = (u: any) => {
    return u?.id || null
  }

  // Registrar un movimiento de inventario y actualizar el stock
  const handleMovementSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    const qty = parseFloat(quantity)
    const cost = parseFloat(unitCost)

    if (isNaN(qty) || isNaN(cost)) {
      alert('Por favor ingresa números válidos para cantidad y costo.')
      return
    }

    try {
      const totalCost = qty * cost

      // 1. Registrar el movimiento en 'inventory_movements'
      const { error: movError } = await supabase
        .from('inventory_movements')
        .insert({
          tenant_id: user.tenant_id,
          warehouse_id: selectedWarehouse,
          inventory_item_id: selectedItem,
          user_id: sessionUserId(user),
          movement_type: movementType,
          quantity: qty,
          unit_cost: cost,
          total_cost: totalCost,
          notes: notes
        })

      if (movError) throw movError

      // 2. Actualizar o crear el registro en 'warehouse_stocks'
      const { data: existingStock } = await supabase
        .from('warehouse_stocks')
        .select('id, quantity')
        .eq('warehouse_id', selectedWarehouse)
        .eq('inventory_item_id', selectedItem)
        .single()

      if (existingStock) {
        const updatedQty = Number(existingStock.quantity) + (movementType === 'purchase_in' ? qty : -qty)
        await supabase
          .from('warehouse_stocks')
          .update({ quantity: updatedQty })
          .eq('id', existingStock.id)
      } else if (movementType === 'purchase_in') {
        await supabase
          .from('warehouse_stocks')
          .insert({
            tenant_id: user.tenant_id,
            warehouse_id: selectedWarehouse,
            inventory_item_id: selectedItem,
            quantity: qty
          })
      }

      alert('¡Movimiento de inventario registrado con éxito!')
      setQuantity('')
      setUnitCost('')
      setNotes('')
      setSelectedItem('')
      setSelectedWarehouse('')
      setActiveTab('stocks')
      await loadInventoryData(user.tenant_id)

    } catch (err: unknown) {
      const errorObj = err as Error
      alert('Error al registrar movimiento: ' + errorObj.message)
    }
  }

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-100 text-slate-800'}`}>
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium tracking-wide">Cargando inventarios y almacenes...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 p-4 sm:p-8 relative overflow-hidden ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Fondo ambiental dinámico */}
      <div className={`absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[140px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-indigo-900/10' : 'bg-indigo-300/30'}`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[160px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-emerald-900/10' : 'bg-emerald-300/20'}`} />

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        
        {/* Cabecera / Header Glassmorphism */}
        <header className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 rounded-3xl backdrop-blur-2xl border transition-all duration-500 shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/70 border-slate-200/80 shadow-slate-200/50'}`}>
          <div className="flex items-center space-x-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-md ${darkMode ? 'bg-gradient-to-tr from-indigo-600 to-emerald-500 text-white' : 'bg-gradient-to-tr from-indigo-500 to-emerald-400 text-white'}`}>
              📦
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Inventarios y Almacenes</h1>
              <p className={`text-xs sm:text-sm mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Control logístico y stock por departamento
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

        {/* Pestañas de Navegación */}
        <div className={`flex flex-wrap gap-2 p-1.5 rounded-2xl backdrop-blur-xl border transition-all duration-500 ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-slate-200/60 border-slate-200'}`}>
          <button 
            onClick={() => setActiveTab('stocks')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'stocks' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            📊 Stock en Almacenes
          </button>
          <button 
            onClick={() => setActiveTab('items')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'items' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            📋 Catálogo de Ítems
          </button>
          <button 
            onClick={() => setActiveTab('movement')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'movement' 
                ? (darkMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            ➕ Registrar Movimiento
          </button>
        </div>

        {/* VISTA 1: STOCK EN ALMACENES */}
        {activeTab === 'stocks' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold tracking-wide">Existencias Actuales por Almacén</h2>
            {stocks.length === 0 ? (
              <div className={`p-8 rounded-3xl backdrop-blur-xl border text-center ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-white/70 border-slate-200 text-slate-500'}`}>
                No hay registros de stock en los almacenes. Registra un movimiento o añade existencias.
              </div>
            ) : (
              <div className={`rounded-3xl overflow-hidden backdrop-blur-xl border shadow-sm ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white/80 border-slate-200'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-xs uppercase tracking-wider font-semibold ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-slate-100/80 border-slate-200 text-slate-600'}`}>
                        <th className="p-4">Almacén</th>
                        <th className="p-4">Departamento</th>
                        <th className="p-4">Insumo / Artículo</th>
                        <th className="p-4">Categoría</th>
                        <th className="p-4">Cantidad Actual</th>
                        <th className="p-4">Costo Promedio</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/40 dark:divide-white/5 text-sm">
                      {stocks.map((st) => (
                        <tr key={st.id} className={`transition-colors ${darkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50'}`}>
                          <td className="p-4 font-bold text-indigo-500 dark:text-indigo-400">{st.warehouses?.name || 'N/A'}</td>
                          <td className={`p-4 capitalize ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{st.warehouses?.department_type || 'N/A'}</td>
                          <td className="p-4 font-medium">{st.inventory_items?.name || 'N/A'}</td>
                          <td className={`p-4 capitalize ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{st.inventory_items?.category || 'N/A'}</td>
                          <td className="p-4 font-bold text-emerald-500 dark:text-emerald-400">
                            {st.quantity} <span className={`text-xs font-normal ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{st.inventory_items?.unit}</span>
                          </td>
                          <td className={`p-4 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Q {st.inventory_items?.average_cost || 0.00}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VISTA 2: CATÁLOGO DE ÍTEMS */}
        {activeTab === 'items' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold tracking-wide">Catálogo General de Ítems e Insumos</h2>
            {items.length === 0 ? (
              <div className={`p-8 rounded-3xl backdrop-blur-xl border text-center ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-white/70 border-slate-200 text-slate-500'}`}>
                No hay ítems registrados. Agrégalos en la tabla `inventory_items` de Supabase.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {items.map((item) => (
                  <div key={item.id} className={`p-5 rounded-3xl backdrop-blur-xl border shadow-sm flex flex-col justify-between ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/70 border-slate-200'}`}>
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="text-lg font-bold">{item.name}</h3>
                        <span className={`text-[10px] px-2.5 py-1 rounded-lg uppercase font-semibold border ${darkMode ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20' : 'bg-indigo-50 text-indigo-700 border-indigo-200'}`}>
                          {item.category}
                        </span>
                      </div>
                      <p className={`text-xs mb-3 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        Unidad de Medida: <strong className={darkMode ? 'text-white' : 'text-slate-800'}>{item.unit}</strong>
                      </p>
                    </div>
                    <div className={`flex justify-between items-center mt-4 pt-3 border-t text-xs ${darkMode ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <span>Costo Promedio: <strong className="text-emerald-500 dark:text-emerald-400">Q {item.average_cost}</strong></span>
                      <span>Alerta Mínima: <strong className="text-amber-500 dark:text-amber-400">{item.min_stock_alert}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VISTA 3: REGISTRAR MOVIMIENTO / COMPRA */}
        {activeTab === 'movement' && (
          <div className={`max-w-2xl p-8 rounded-3xl backdrop-blur-xl border shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/80 border-slate-200'}`}>
            <h2 className="text-xl font-bold mb-6 tracking-wide">Registrar Movimiento de Inventario</h2>
            <form onSubmit={handleMovementSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">Almacén Destino / Origen</label>
                <select 
                  required 
                  value={selectedWarehouse} 
                  onChange={e => setSelectedWarehouse(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-[#0b0f19] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                >
                  <option value="">-- Seleccione un almacén --</option>
                  {warehouses.map(w => (
                    <option key={w.id} value={w.id}>{w.name} ({w.department_type})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">Artículo / Insumo</label>
                <select 
                  required 
                  value={selectedItem} 
                  onChange={e => setSelectedItem(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-[#0b0f19] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                >
                  <option value="">-- Seleccione un ítem del catálogo --</option>
                  {items.map(i => (
                    <option key={i.id} value={i.id}>{i.name} ({i.category})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">Tipo de Movimiento</label>
                  <select 
                    value={movementType} 
                    onChange={e => setMovementType(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-[#0b0f19] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  >
                    <option value="purchase_in">Entrada por Compra (IN)</option>
                    <option value="consumption_out">Salida por Consumo (OUT)</option>
                    <option value="adjustment">Ajuste de Inventario</option>
                    <option value="transfer">Transferencia</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">Cantidad</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    required 
                    value={quantity} 
                    onChange={e => setQuantity(e.target.value)} 
                    placeholder="Ej. 50"
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">Costo Unitario (Q)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  required 
                  value={unitCost} 
                  onChange={e => setUnitCost(e.target.value)} 
                  placeholder="Ej. 12.50"
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">Notas u Observación</label>
                <textarea 
                  value={notes} 
                  onChange={e => setNotes(e.target.value)} 
                  placeholder="Ej. Compra de proveedor local..."
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  rows={2}
                />
              </div>

              <button 
                type="submit" 
                className="w-full py-3.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-500 hover:to-emerald-400 shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all mt-2"
              >
                Registrar Movimiento 📦
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  )
}
