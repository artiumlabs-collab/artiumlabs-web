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
          user_id: sessionUserId(user), // id del usuario logueado
          movement_type: movementType,
          quantity: qty,
          unit_cost: cost,
          total_cost: totalCost,
          notes: notes
        })

      if (movError) throw movError

      // 2. Actualizar o crear el registro en 'warehouse_stocks'
      // Verificamos si ya existe stock de este ítem en este almacén
      const { data: existingStock } = await supabase
        .from('warehouse_stocks')
        .select('id, quantity')
        .eq('warehouse_id', selectedWarehouse)
        .eq('inventory_item_id', selectedItem)
        .single()

      let newQuantity = qty
      if (movementType === 'consumption_out') {
        newQuantity = -qty
      }

      if (existingStock) {
        // Actualizar cantidad sumando o restando
        const updatedQty = Number(existingStock.quantity) + (movementType === 'purchase_in' ? qty : -qty)
        await supabase
          .from('warehouse_stocks')
          .update({ quantity: updatedQty })
          .eq('id', existingStock.id)
      } else if (movementType === 'purchase_in') {
        // Crear nuevo registro de stock si es entrada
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

  // Helper auxiliar temporal para el ID del usuario actual de la sesión
  const sessionUserId = (u: any) => {
    return u?.id || null
  }

  if (loading) {
    return <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">Cargando inventarios y almacenes...</div>
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      {/* Cabecera */}
      <div className="flex justify-between items-center mb-8 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-3xl font-bold">📦 Inventarios y Almacenes</h1>
          <p className="text-gray-400 text-sm mt-1">Control logístico y stock por departamento</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => router.push('/reception')}
            className="bg-gray-800 border border-gray-700 text-gray-300 px-4 py-2 rounded hover:bg-gray-700 transition text-sm"
          >
            Ir a Recepción
          </button>
          <button 
            onClick={async () => { await supabase.auth.signOut(); router.push('/login'); }}
            className="bg-red-600/25 border border-red-500 text-red-400 px-4 py-2 rounded hover:bg-red-600 hover:text-white transition text-sm"
          >
            Cerrar Sesión
          </button>
        </div>
      </div>

      {/* Pestañas */}
      <div className="flex gap-4 mb-6">
        <button 
          onClick={() => setActiveTab('stocks')}
          className={`px-4 py-2 rounded-lg font-medium transition ${activeTab === 'stocks' ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
        >
          📊 Stock en Almacenes
        </button>
        <button 
          onClick={() => setActiveTab('items')}
          className={`px-4 py-2 rounded-lg font-medium transition ${activeTab === 'items' ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
        >
          📋 Catálogo de Ítems
        </button>
        <button 
          onClick={() => setActiveTab('movement')}
          className={`px-4 py-2 rounded-lg font-medium transition ${activeTab === 'movement' ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
        >
          ➕ Registrar Movimiento / Compra
        </button>
      </div>

      {/* VISTA 1: STOCK EN ALMACENES */}
      {activeTab === 'stocks' && (
        <div>
          <h2 className="text-xl font-semibold mb-4">Existencias Actuales por Almacén</h2>
          {stocks.length === 0 ? (
            <div className="bg-gray-800 p-6 rounded-xl text-center text-gray-400">
              No hay registros de stock en los almacenes. Registra un movimiento o añade existencias.
            </div>
          ) : (
            <div className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-700/50 border-b border-gray-700 text-gray-300 text-sm">
                    <th className="p-3">Almacén</th>
                    <th className="p-3">Departamento</th>
                    <th className="p-3">Insumo / Artículo</th>
                    <th className="p-3">Categoría</th>
                    <th className="p-3">Cantidad Actual</th>
                    <th className="p-3">Costo Promedio</th>
                  </tr>
                </thead>
                <tbody>
                  {stocks.map((st) => (
                    <tr key={st.id} className="border-b border-gray-700/50 hover:bg-gray-700/20 text-sm">
                      <td className="p-3 font-bold text-indigo-300">{st.warehouses?.name || 'N/A'}</td>
                      <td className="p-3 capitalize text-gray-400">{st.warehouses?.department_type || 'N/A'}</td>
                      <td className="p-3 font-medium">{st.inventory_items?.name || 'N/A'}</td>
                      <td className="p-3 text-gray-400 capitalize">{st.inventory_items?.category || 'N/A'}</td>
                      <td className="p-3 font-bold text-green-400">
                        {st.quantity} <span className="text-xs text-gray-400 font-normal">{st.inventory_items?.unit}</span>
                      </td>
                      <td className="p-3 text-gray-300">Q {st.inventory_items?.average_cost || 0.00}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VISTA 2: CATÁLOGO DE ÍTEMS */}
      {activeTab === 'items' && (
        <div>
          <h2 className="text-xl font-semibold mb-4">Catálogo General de Ítems e Insumos</h2>
          {items.length === 0 ? (
            <div className="bg-gray-800 p-6 rounded-xl text-center text-gray-400">
              No hay ítems registrados. Agrégalos en la tabla `inventory_items` de Supabase.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => (
                <div key={item.id} className="bg-gray-800 border border-gray-700 p-5 rounded-xl">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-bold">{item.name}</h3>
                    <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500 text-xs px-2 py-1 rounded uppercase font-semibold">
                      {item.category}
                    </span>
                  </div>
                  <p className="text-sm text-gray-400 mb-2">Unidad de Medida: <strong className="text-white">{item.unit}</strong></p>
                  <div className="flex justify-between items-center mt-4 pt-3 border-t border-gray-700 text-sm">
                    <span className="text-gray-400">Costo Promedio: <strong className="text-green-400">Q {item.average_cost}</strong></span>
                    <span className="text-gray-400">Alerta Mínima: <strong className="text-yellow-400">{item.min_stock_alert}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VISTA 3: REGISTRAR MOVIMIENTO / COMPRA */}
      {activeTab === 'movement' && (
        <div className="max-w-xl bg-gray-800 p-6 rounded-xl border border-gray-700">
          <h2 className="text-xl font-semibold mb-4">Registrar Movimiento de Inventario</h2>
          <form onSubmit={handleMovementSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Seleccionar Almacén Destino / Origen</label>
              <select 
                required 
                value={selectedWarehouse} 
                onChange={e => setSelectedWarehouse(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 rounded border border-gray-600 focus:outline-none focus:border-indigo-500 text-sm"
              >
                <option value="">-- Seleccione un almacén --</option>
                {warehouses.map(w => (
                  <option key={w.id} value={w.id}>{w.name} ({w.department_type})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Seleccionar Artículo / Insumo</label>
              <select 
                required 
                value={selectedItem} 
                onChange={e => setSelectedItem(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 rounded border border-gray-600 focus:outline-none focus:border-indigo-500 text-sm"
              >
                <option value="">-- Seleccione un ítem del catálogo --</option>
                {items.map(i => (
                  <option key={i.id} value={i.id}>{i.name} ({i.category})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Tipo de Movimiento</label>
                <select 
                  value={movementType} 
                  onChange={e => setMovementType(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 rounded border border-gray-600 focus:outline-none focus:border-indigo-500 text-sm"
                >
                  <option value="purchase_in">Entrada por Compra (IN)</option>
                  <option value="consumption_out">Salida por Consumo (OUT)</option>
                  <option value="adjustment">Ajuste de Inventario</option>
                  <option value="transfer">Transferencia</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Cantidad</label>
                <input 
                  type="number" 
                  step="0.01" 
                  required 
                  value={quantity} 
                  onChange={e => setQuantity(e.target.value)} 
                  placeholder="Ej. 50"
                  className="w-full px-3 py-2 bg-gray-700 rounded border border-gray-600 focus:outline-none focus:border-indigo-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Costo Unitario (Q)</label>
              <input 
                type="number" 
                step="0.01" 
                required 
                value={unitCost} 
                onChange={e => setUnitCost(e.target.value)} 
                placeholder="Ej. 12.50"
                className="w-full px-3 py-2 bg-gray-700 rounded border border-gray-600 focus:outline-none focus:border-indigo-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Notas u Observación</label>
              <textarea 
                value={notes} 
                onChange={e => setNotes(e.target.value)} 
                placeholder="Ej. Compra de proveedor local de café..."
                className="w-full px-3 py-2 bg-gray-700 rounded border border-gray-600 focus:outline-none focus:border-indigo-500 text-sm"
                rows={2}
              />
            </div>

            <button 
              type="submit" 
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 transition rounded-lg font-semibold text-white shadow-lg mt-2"
            >
              Registrar Movimiento 📦
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
