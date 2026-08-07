'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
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

interface Warehouse {
  id: string
  name: string
  department_type: 'general' | 'restaurant' | 'maintenance' | 'housekeeping' | 'bar'
  location_description?: string
}

interface Supplier {
  id: string
  company_name: string
  contact_name?: string
  phone?: string
  email?: string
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
  warehouse_id: string
  inventory_item_id: string
  quantity: number
  warehouses: { name: string; department_type: string } | null
  inventory_items: { 
    name: string; 
    category: string; 
    unit: string; 
    average_cost: number; 
    min_stock_alert: number; 
  } | null
}

interface PurchaseOrderItem {
  id: string
  inventory_item_id: string
  quantity: number
  unit_cost: number
  total_cost: number
  inventory_items: { name: string; unit: string } | null
}

interface PurchaseOrder {
  id: string
  supplier_id: string
  destination_warehouse_id: string
  status: 'pending' | 'received'
  total_amount: number
  created_at: string
  suppliers: { company_name: string } | null
  warehouses: { name: string } | null
  purchase_order_items: PurchaseOrderItem[]
}

interface InventoryMovement {
  id: string
  created_at: string
  movement_type: string
  quantity: number
  unit_cost: number
  total_cost: number
  notes: string
  warehouses: { name: string } | null
  inventory_items: { name: string; unit: string } | null
  users: { full_name: string } | null
}

interface POItemInput {
  inventory_item_id: string
  quantity: number
  unit_cost: number
}

export default function InventoryDashboardPage() {
  const [user, setUser] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [darkMode, setDarkMode] = useState(true)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'stocks' | 'items' | 'warehouses' | 'suppliers' | 'orders' | 'transfers' | 'movements'>('dashboard')
  
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [items, setItems] = useState<InventoryItem[]>([])
  const [stocks, setStocks] = useState<WarehouseStock[]>([])
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [movements, setMovements] = useState<InventoryMovement[]>([])

  const [stockFilterWarehouse, setStockFilterWarehouse] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')

  // Formularios
  const [newSupplier, setNewSupplier] = useState({ company_name: '', contact_name: '', phone: '', email: '' })
  const [newItem, setNewItem] = useState({ name: '', category: '', unit: '', average_cost: 0, min_stock_alert: 0 })
  const [newWarehouse, setNewWarehouse] = useState<{ name: string; department_type: Warehouse['department_type']; location_description: string }>({ name: '', department_type: 'general', location_description: '' })
  
  // Órdenes de Compra
  const [poSupplierId, setPoSupplierId] = useState('')
  const [poWarehouseId, setPoWarehouseId] = useState('')
  const [poLines, setPoLines] = useState<POItemInput[]>([])
  const [poStatusDirect, setPoStatusDirect] = useState<'pending' | 'received'>('pending')
  const [tempLineItem, setTempLineItem] = useState<POItemInput>({ inventory_item_id: '', quantity: 1, unit_cost: 0 })

  // Transferencias Internas
  const [transferData, setTransferData] = useState({
    source_warehouse_id: '',
    dest_warehouse_id: '',
    inventory_item_id: '',
    quantity: 1,
    notes: ''
  })

  const router = useRouter()

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type })
    setTimeout(() => setNotification(null), 5000)
  }

  const loadInventoryData = useCallback(async (tenantId: string) => {
    try {
      const { data: whData } = await supabase.from('warehouses').select('*').eq('tenant_id', tenantId)
      setWarehouses((whData as Warehouse[]) || [])

      const { data: supData } = await supabase.from('suppliers').select('*').eq('tenant_id', tenantId)
      setSuppliers((supData as Supplier[]) || [])

      const { data: itemsData } = await supabase.from('inventory_items').select('*').eq('tenant_id', tenantId)
      setItems((itemsData as InventoryItem[]) || [])

      const { data: stockData } = await supabase
        .from('warehouse_stocks')
        .select('id, warehouse_id, inventory_item_id, quantity, warehouses(name, department_type), inventory_items(name, category, unit, average_cost, min_stock_alert)')
        .eq('tenant_id', tenantId)
      setStocks((stockData as unknown as WarehouseStock[]) || [])

      const { data: poData } = await supabase
        .from('purchase_orders')
        .select(`
          id, supplier_id, destination_warehouse_id, status, total_amount, created_at,
          suppliers (company_name),
          warehouses (name),
          purchase_order_items (id, inventory_item_id, quantity, unit_cost, total_cost, inventory_items (name, unit))
        `)
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false })
      setPurchaseOrders((poData as unknown as PurchaseOrder[]) || [])

      const { data: movData } = await supabase
        .from('inventory_movements')
        .select(`
          id, created_at, movement_type, quantity, unit_cost, total_cost, notes,
          warehouses (name),
          inventory_items (name, unit),
          users (full_name)
        `)
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false })
        .limit(50)
      setMovements((movData as unknown as InventoryMovement[]) || [])

    } catch (error) {
      console.error('Error al sincronizar inventarios:', error)
      showNotification('Error al sincronizar datos con el servidor.', 'error')
    }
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

  // KPIs Inteligentes calculados
  const inventoryMetrics = useMemo(() => {
    let totalValuation = 0
    let criticalItemsCount = 0
    const itemStockMap: Record<string, number> = {}

    stocks.forEach(st => {
      const cost = st.inventory_items?.average_cost || 0
      totalValuation += st.quantity * cost

      const itemId = st.inventory_item_id
      itemStockMap[itemId] = (itemStockMap[itemId] || 0) + st.quantity
    })

    // Contar cuántos ítems están globalmente por debajo de su alerta mínima
    items.forEach(it => {
      const globalQty = itemStockMap[it.id] || 0
      if (globalQty <= it.min_stock_alert) {
        criticalItemsCount++
      }
    })

    const pendingOrdersAmount = purchaseOrders
      .filter(po => po.status === 'pending')
      .reduce((acc, curr) => acc + curr.total_amount, 0)

    return {
      totalValuation,
      criticalItemsCount,
      pendingOrdersCount: purchaseOrders.filter(po => po.status === 'pending').length,
      pendingOrdersAmount
    }
  }, [stocks, items, purchaseOrders])

  // Artículos en estado crítico para reabastecimiento inteligente
  const criticalReorderItems = useMemo(() => {
    const itemStockMap: Record<string, number> = {}
    stocks.forEach(st => {
      itemStockMap[st.inventory_item_id] = (itemStockMap[st.inventory_item_id] || 0) + st.quantity
    })

    return items.filter(it => (itemStockMap[it.id] || 0) <= it.min_stock_alert)
  }, [items, stocks])

  // Acción rápida para autocompletar una orden de compra con insumos críticos
  const handleSmartReorderFill = () => {
    if (criticalReorderItems.length === 0) {
      showNotification('No hay insumos en nivel crítico en este momento.', 'error')
      return
    }

    const suggestedLines: POItemInput[] = criticalReorderItems.map(it => ({
      inventory_item_id: it.id,
      quantity: Math.max(10, it.min_stock_alert * 2), // Sugerencia inteligente de lote
      unit_cost: it.average_cost
    }))

    setPoLines(suggestedLines)
    setActiveTab('orders')
    showNotification(`¡Asistente IA cargó ${suggestedLines.length} insumos críticos a la orden!`)
  }

  // Operaciones de Registro
  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !newSupplier.company_name.trim()) return
    setActionLoading(true)

    try {
      const { error } = await supabase.from('suppliers').insert({
        tenant_id: user.tenant_id,
        company_name: newSupplier.company_name.trim(),
        contact_name: newSupplier.contact_name.trim() || null,
        phone: newSupplier.phone.trim() || null,
        email: newSupplier.email.trim() || null
      })
      if (error) throw error
      showNotification('Proveedor registrado con éxito.')
      setNewSupplier({ company_name: '', contact_name: '', phone: '', email: '' })
      await loadInventoryData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showNotification(errorObj.message || 'Error al guardar proveedor.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !newItem.name.trim() || !newItem.category.trim() || !newItem.unit.trim()) return
    setActionLoading(true)

    try {
      const { error } = await supabase.from('inventory_items').insert({
        tenant_id: user.tenant_id,
        name: newItem.name.trim(),
        category: newItem.category.trim(),
        unit: newItem.unit.trim(),
        average_cost: Number(newItem.average_cost) || 0,
        min_stock_alert: Number(newItem.min_stock_alert) || 0
      })
      if (error) throw error
      showNotification('Artículo añadido al catálogo de insumos.')
      setNewItem({ name: '', category: '', unit: '', average_cost: 0, min_stock_alert: 0 })
      await loadInventoryData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showNotification(errorObj.message || 'Error al guardar artículo.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCreateWarehouse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !newWarehouse.name.trim()) return
    setActionLoading(true)

    try {
      const { error } = await supabase.from('warehouses').insert({
        tenant_id: user.tenant_id,
        name: newWarehouse.name.trim(),
        department_type: newWarehouse.department_type,
        location_description: newWarehouse.location_description.trim() || null
      })
      if (error) throw error
      showNotification('Almacén registrado con éxito.')
      setNewWarehouse({ name: '', department_type: 'general', location_description: '' })
      await loadInventoryData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showNotification(errorObj.message || 'Error al guardar almacén.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // Transferencia Interna entre Bodegas
  const handleInternalTransfer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (transferData.source_warehouse_id === transferData.dest_warehouse_id) {
      showNotification('La bodega de origen y destino no pueden ser la misma.', 'error')
      return
    }

    setActionLoading(true)
    try {
      const qty = Number(transferData.quantity)
      if (qty <= 0) throw new Error('Cantidad inválida.')

      // Verificar stock disponible en origen
      const { data: sourceStock } = await supabase
        .from('warehouse_stocks')
        .select('id, quantity')
        .eq('warehouse_id', transferData.source_warehouse_id)
        .eq('inventory_item_id', transferData.inventory_item_id)
        .maybeSingle()

      if (!sourceStock || Number(sourceStock.quantity) < qty) {
        throw new Error('Stock insuficiente en la bodega de origen seleccionada.')
      }

      // Descontar origen
      await supabase
        .from('warehouse_stocks')
        .update({ quantity: Number(sourceStock.quantity) - qty })
        .eq('id', sourceStock.id)

      // Aumentar o crear en destino
      const { data: destStock } = await supabase
        .from('warehouse_stocks')
        .select('id, quantity')
        .eq('warehouse_id', transferData.dest_warehouse_id)
        .eq('inventory_item_id', transferData.inventory_item_id)
        .maybeSingle()

      if (destStock) {
        await supabase
          .from('warehouse_stocks')
          .update({ quantity: Number(destStock.quantity) + qty })
          .eq('id', destStock.id)
      } else {
        await supabase.from('warehouse_stocks').insert({
          tenant_id: user.tenant_id,
          warehouse_id: transferData.dest_warehouse_id,
          inventory_item_id: transferData.inventory_item_id,
          quantity: qty
        })
      }

      // Registrar movimientos de auditoría
      const currentItem = items.find(i => i.id === transferData.inventory_item_id)
      const cost = currentItem ? currentItem.average_cost : 0

      await supabase.from('inventory_movements').insert([
        {
          tenant_id: user.tenant_id,
          warehouse_id: transferData.source_warehouse_id,
          inventory_item_id: transferData.inventory_item_id,
          user_id: user.id,
          movement_type: 'transfer_out',
          quantity: qty,
          unit_cost: cost,
          total_cost: qty * cost,
          notes: `Transferencia interna salida. ${transferData.notes}`
        },
        {
          tenant_id: user.tenant_id,
          warehouse_id: transferData.dest_warehouse_id,
          inventory_item_id: transferData.inventory_item_id,
          user_id: user.id,
          movement_type: 'transfer_in',
          quantity: qty,
          unit_cost: cost,
          total_cost: qty * cost,
          notes: `Transferencia interna entrada. ${transferData.notes}`
        }
      ])

      showNotification('¡Transferencia interna ejecutada con éxito!')
      setTransferData({ source_warehouse_id: '', dest_warehouse_id: '', inventory_item_id: '', quantity: 1, notes: '' })
      await loadInventoryData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showNotification(errorObj.message || 'Error en la transferencia.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // Órdenes de Compra
  const addPoLine = () => {
    if (!tempLineItem.inventory_item_id || tempLineItem.quantity <= 0 || tempLineItem.unit_cost < 0) {
      showNotification('Complete los campos del artículo.', 'error')
      return
    }

    const existingIndex = poLines.findIndex(line => line.inventory_item_id === tempLineItem.inventory_item_id)
    if (existingIndex > -1) {
      const updatedLines = [...poLines]
      updatedLines[existingIndex].quantity += tempLineItem.quantity
      updatedLines[existingIndex].unit_cost = tempLineItem.unit_cost
      setPoLines(updatedLines)
    } else {
      setPoLines([...poLines, { ...tempLineItem }])
    }
    setTempLineItem({ inventory_item_id: '', quantity: 1, unit_cost: 0 })
  }

  const removePoLine = (index: number) => {
    setPoLines(poLines.filter((_, i) => i !== index))
  }

  const poLinesTotal = useMemo(() => {
    return poLines.reduce((acc, curr) => acc + (curr.quantity * curr.unit_cost), 0)
  }, [poLines])

  const handleItemSelectionChange = (itemId: string) => {
    const selected = items.find(i => i.id === itemId)
    setTempLineItem(prev => ({
      ...prev,
      inventory_item_id: itemId,
      unit_cost: selected ? selected.average_cost : 0
    }))
  }

  const executeStockReception = async (
    tenantId: string, 
    warehouseId: string, 
    orderId: string, 
    lines: { inventory_item_id: string; quantity: number; unit_cost: number }[]
  ) => {
    for (const line of lines) {
      const qty = Number(line.quantity)
      const cost = Number(line.unit_cost)
      const itemId = line.inventory_item_id

      await supabase.from('inventory_movements').insert({
        tenant_id: tenantId,
        warehouse_id: warehouseId,
        inventory_item_id: itemId,
        user_id: user?.id || null,
        movement_type: 'purchase_in',
        quantity: qty,
        unit_cost: cost,
        total_cost: qty * cost,
        notes: `Recepción Orden de Compra ID: ${orderId}`
      })

      const { data: existingStock } = await supabase
        .from('warehouse_stocks')
        .select('id, quantity')
        .eq('warehouse_id', warehouseId)
        .eq('inventory_item_id', itemId)
        .maybeSingle()

      if (existingStock) {
        await supabase
          .from('warehouse_stocks')
          .update({ quantity: Number(existingStock.quantity) + qty })
          .eq('id', existingStock.id)
      } else {
        await supabase.from('warehouse_stocks').insert({
          tenant_id: tenantId,
          warehouse_id: warehouseId,
          inventory_item_id: itemId,
          quantity: qty
        })
      }

      // Recálculo WACO (Costo Promedio Ponderado)
      const { data: itemAllStocks } = await supabase
        .from('warehouse_stocks')
        .select('quantity')
        .eq('inventory_item_id', itemId)

      const currentTotalStock = (itemAllStocks || []).reduce((acc, curr) => acc + Number(curr.quantity), 0)
      const oldTotalStock = Math.max(0, currentTotalStock - qty)
      const currentItem = items.find(i => i.id === itemId)
      const oldAverageCost = currentItem ? currentItem.average_cost : 0

      let calculatedNewAverageCost = cost
      if (currentTotalStock > 0) {
        calculatedNewAverageCost = ((oldAverageCost * oldTotalStock) + (qty * cost)) / currentTotalStock
      }
      calculatedNewAverageCost = Math.round(calculatedNewAverageCost * 100) / 100

      await supabase
        .from('inventory_items')
        .update({ average_cost: calculatedNewAverageCost })
        .eq('id', itemId)
    }
  }

  const handleCreatePurchaseOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !poSupplierId || !poWarehouseId || poLines.length === 0) {
      showNotification('Seleccione proveedor, bodega e insumos.', 'error')
      return
    }
    setActionLoading(true)

    try {
      const { data: createdPO, error: poError } = await supabase
        .from('purchase_orders')
        .insert({
          tenant_id: user.tenant_id,
          supplier_id: poSupplierId,
          destination_warehouse_id: poWarehouseId,
          status: poStatusDirect,
          total_amount: poLinesTotal
        })
        .select()
        .single()

      if (poError || !createdPO) throw poError || new Error('Error al crear orden.')

      const itemsToInsert = poLines.map(line => ({
        purchase_order_id: createdPO.id,
        inventory_item_id: line.inventory_item_id,
        quantity: line.quantity,
        unit_cost: line.unit_cost,
        total_cost: line.quantity * line.unit_cost
      }))

      await supabase.from('purchase_order_items').insert(itemsToInsert)

      if (poStatusDirect === 'received') {
        await executeStockReception(user.tenant_id, poWarehouseId, createdPO.id, poLines)
        showNotification('Orden creada y mercadería ingresada a bodega.')
      } else {
        showNotification('Orden de compra guardada como Pendiente.')
      }

      setPoSupplierId('')
      setPoWarehouseId('')
      setPoLines([])
      await loadInventoryData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showNotification(errorObj.message || 'Error al procesar orden.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleReceivePendingOrder = async (order: PurchaseOrder) => {
    if (!user) return
    setActionLoading(true)

    try {
      await supabase.from('purchase_orders').update({ status: 'received' }).eq('id', order.id)
      const linesToProcess = order.purchase_order_items.map(item => ({
        inventory_item_id: item.inventory_item_id,
        quantity: item.quantity,
        unit_cost: item.unit_cost
      }))
      await executeStockReception(user.tenant_id, order.destination_warehouse_id, order.id, linesToProcess)
      showNotification('Orden recibida. Stock y costos ponderados actualizados.')
      await loadInventoryData(user.tenant_id)
    } catch (err: unknown) {
      const errorObj = err as Error
      showNotification(errorObj.message || 'Error en recepción.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // Filtros
  const filteredStocks = useMemo(() => {
    return stocks.filter(stock => {
      const matchWarehouse = stockFilterWarehouse === 'all' || stock.warehouse_id === stockFilterWarehouse
      const itemName = stock.inventory_items?.name.toLowerCase() || ''
      const itemCat = stock.inventory_items?.category.toLowerCase() || ''
      const matchQuery = itemName.includes(searchQuery.toLowerCase()) || itemCat.includes(searchQuery.toLowerCase())
      return matchWarehouse && matchQuery
    })
  }, [stocks, stockFilterWarehouse, searchQuery])

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items
    return items.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()) || item.category.toLowerCase().includes(searchQuery.toLowerCase()))
  }, [items, searchQuery])

  const filteredSuppliers = useMemo(() => {
    if (!searchQuery.trim()) return suppliers
    return suppliers.filter(sup => sup.company_name.toLowerCase().includes(searchQuery.toLowerCase()))
  }, [suppliers, searchQuery])

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-100 text-slate-800'}`}>
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold tracking-wide animate-pulse">Cargando ERP Logístico Inteligente...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 p-4 sm:p-8 relative overflow-hidden ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      <div className={`absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[140px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-blue-900/10' : 'bg-blue-300/20'}`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[160px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-emerald-900/10' : 'bg-emerald-300/15'}`} />

      {notification && (
        <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 p-4 rounded-2xl shadow-2xl backdrop-blur-md border animate-bounce ${
          notification.type === 'success' ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
        }`}>
          <span className="text-lg">{notification.type === 'success' ? '✅' : '❌'}</span>
          <span className="text-sm font-medium">{notification.message}</span>
        </div>
      )}

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        
        {/* Header Principal */}
        <header className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 rounded-3xl backdrop-blur-2xl border transition-all duration-500 shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/70 border-slate-200/80 shadow-slate-200/50'}`}>
          <div className="flex items-center space-x-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-md ${darkMode ? 'bg-gradient-to-tr from-blue-600 to-emerald-500 text-white' : 'bg-gradient-to-tr from-blue-500 to-emerald-400 text-white'}`}>
              🏬
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight">Centro de Abasto e Inventarios Pro</h1>
              <p className={`text-xs sm:text-sm mt-0.5 font-medium ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Sistema ERP Inteligente • Costos Ponderados & Logística Departamental
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button 
              onClick={() => router.push('/reception')}
              className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm transition border ${darkMode ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'}`}
            >
              Ir a Recepción
            </button>
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className={`p-3 rounded-xl border transition-all duration-300 flex items-center justify-center ${darkMode ? 'bg-white/5 border-white/10 text-yellow-300 hover:bg-white/10' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'}`}
              title="Alternar Modo Oscuro/Claro"
            >
              {darkMode ? '☀️' : '🌙'}
            </button>
            <button 
              onClick={async () => { await supabase.auth.signOut(); router.push('/login'); }}
              className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 border ${
                darkMode ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500 hover:text-white' : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white'
              }`}
            >
              Cerrar Sesión
            </button>
          </div>
        </header>

        {/* Pestañas de Navegación */}
        <nav className={`flex flex-wrap gap-2 p-2 rounded-2xl backdrop-blur-xl border transition-all duration-500 ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-slate-200/60 border-slate-200'}`}>
          <button 
            onClick={() => { setActiveTab('dashboard'); setSearchQuery(''); }}
            className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'dashboard' ? (darkMode ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-blue-500 text-white shadow-md') : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-950')
            }`}
          >
            ⚡ Dashboard KPI
          </button>
          <button 
            onClick={() => { setActiveTab('stocks'); setSearchQuery(''); }}
            className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'stocks' ? (darkMode ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-blue-500 text-white shadow-md') : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-950')
            }`}
          >
            📊 Existencias
          </button>
          <button 
            onClick={() => { setActiveTab('items'); setSearchQuery(''); }}
            className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'items' ? (darkMode ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-blue-500 text-white shadow-md') : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-950')
            }`}
          >
            📋 Catálogo
          </button>
          <button 
            onClick={() => { setActiveTab('warehouses'); setSearchQuery(''); }}
            className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'warehouses' ? (darkMode ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-blue-500 text-white shadow-md') : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-950')
            }`}
          >
            🏢 Bodegas
          </button>
          <button 
            onClick={() => { setActiveTab('suppliers'); setSearchQuery(''); }}
            className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'suppliers' ? (darkMode ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-blue-500 text-white shadow-md') : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-950')
            }`}
          >
            🤝 Proveedores
          </button>
          <button 
            onClick={() => { setActiveTab('orders'); setSearchQuery(''); }}
            className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'orders' ? (darkMode ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-blue-500 text-white shadow-md') : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-950')
            }`}
          >
            🛒 Órdenes Compra
          </button>
          <button 
            onClick={() => { setActiveTab('transfers'); setSearchQuery(''); }}
            className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'transfers' ? (darkMode ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-blue-500 text-white shadow-md') : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-950')
            }`}
          >
            🔄 Transferencias
          </button>
          <button 
            onClick={() => { setActiveTab('movements'); setSearchQuery(''); }}
            className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ${
              activeTab === 'movements' ? (darkMode ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-blue-500 text-white shadow-md') : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-950')
            }`}
          >
            📜 Auditoría Logs
          </button>
        </nav>

        {/* ==========================================
            PESTAÑA 0: DASHBOARD KPI & SMART REORDER
           ========================================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Tarjetas KPI Superiores */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className={`p-6 rounded-3xl border shadow-sm ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
                <p className="text-xs uppercase font-extrabold text-slate-400 tracking-wider">Valorización Total (Q)</p>
                <p className="text-3xl font-black text-emerald-400 mt-2">Q {inventoryMetrics.totalValuation.toFixed(2)}</p>
                <p className="text-[10px] text-slate-500 mt-1">Calculado con costo ponderado actual</p>
              </div>

              <div className={`p-6 rounded-3xl border shadow-sm ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
                <p className="text-xs uppercase font-extrabold text-slate-400 tracking-wider">Insumos Críticos / Mínimo</p>
                <p className="text-3xl font-black text-amber-400 mt-2">{inventoryMetrics.criticalItemsCount}</p>
                <p className="text-[10px] text-slate-500 mt-1">Requieren atención de compras</p>
              </div>

              <div className={`p-6 rounded-3xl border shadow-sm ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
                <p className="text-xs uppercase font-extrabold text-slate-400 tracking-wider">Órdenes Pendientes</p>
                <p className="text-3xl font-black text-blue-400 mt-2">{inventoryMetrics.pendingOrdersCount}</p>
                <p className="text-[10px] text-slate-500 mt-1">Por un valor de Q {inventoryMetrics.pendingOrdersAmount.toFixed(2)}</p>
              </div>

              <div className={`p-6 rounded-3xl border shadow-sm ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
                <p className="text-xs uppercase font-extrabold text-slate-400 tracking-wider">Bodegas Activas</p>
                <p className="text-3xl font-black text-purple-400 mt-2">{warehouses.length}</p>
                <p className="text-[10px] text-slate-500 mt-1">Distribución departamental</p>
              </div>
            </div>

            {/* Asistente Inteligente de Reabastecimiento */}
            <div className={`p-8 rounded-3xl border shadow-xl ${darkMode ? 'bg-gradient-to-r from-blue-950/40 to-emerald-950/40 border-white/10' : 'bg-gradient-to-r from-blue-50 to-emerald-50 border-blue-200'}`}>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="text-xl font-black flex items-center gap-2">
                    <span>🤖</span> Asistente IA de Reabastecimiento Automático
                  </h3>
                  <p className={`text-xs mt-1 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                    Detectados <strong className="text-amber-400">{criticalReorderItems.length} artículos</strong> en nivel de stock crítico o agotado. El sistema puede autocompletar una orden de compra optimizada.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSmartReorderFill}
                  className="px-6 py-3 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 shadow-lg shadow-emerald-500/25 transition-all shrink-0"
                >
                  🚀 Generar Orden de Compra Inteligente
                </button>
              </div>

              {criticalReorderItems.length > 0 && (
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {criticalReorderItems.map(item => (
                    <div key={item.id} className={`p-3 rounded-2xl border text-xs flex justify-between items-center ${darkMode ? 'bg-black/30 border-white/5' : 'bg-white border-slate-200'}`}>
                      <div>
                        <p className="font-bold">{item.name}</p>
                        <p className="text-[10px] text-amber-400">Mínimo requerido: {item.min_stock_alert} {item.unit}</p>
                      </div>
                      <span className="px-2 py-1 rounded bg-amber-500/10 text-amber-400 font-extrabold">Crítico</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==========================================
            PESTAÑA 1: EXISTENCIAS FÍSICAS
           ========================================== */}
        {activeTab === 'stocks' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="relative flex-1 w-full">
                <span className="absolute left-4 top-3.5 text-slate-400">🔍</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Buscar existencias por artículo o categoría..."
                  className={`w-full pl-11 pr-4 py-3 rounded-xl text-sm border focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all ${
                    darkMode ? 'bg-white/[0.03] border-white/10 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-800 placeholder-slate-400'
                  }`}
                />
              </div>
              <select
                value={stockFilterWarehouse}
                onChange={e => setStockFilterWarehouse(e.target.value)}
                className={`px-4 py-3 rounded-xl text-sm border focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all w-full sm:w-auto ${
                  darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <option value="all">Todas las Bodegas</option>
                {warehouses.map(w => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>

            {filteredStocks.length === 0 ? (
              <div className={`p-12 rounded-3xl text-center border ${darkMode ? 'bg-white/[0.01] border-white/5 text-slate-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                No se encontraron existencias físicas en las bodegas.
              </div>
            ) : (
              <div className={`rounded-3xl overflow-hidden border shadow-lg ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-xs uppercase tracking-wider font-extrabold ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-slate-100/80 border-slate-200 text-slate-600'}`}>
                        <th className="p-4">Almacén</th>
                        <th className="p-4">Artículo</th>
                        <th className="p-4">Categoría</th>
                        <th className="p-4">Cantidad</th>
                        <th className="p-4">Costo Ponderado</th>
                        <th className="p-4">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/40 dark:divide-white/5 text-sm font-medium">
                      {filteredStocks.map((st) => {
                        const isUnderMin = st.inventory_items ? st.quantity <= st.inventory_items.min_stock_alert : false
                        return (
                          <tr key={st.id} className={`transition-colors ${darkMode ? 'hover:bg-white/[0.01]' : 'hover:bg-slate-50'}`}>
                            <td className="p-4">
                              <span className="font-bold text-blue-400">{st.warehouses?.name || 'Bodega'}</span>
                              <span className={`block text-[10px] uppercase font-semibold mt-0.5 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{st.warehouses?.department_type}</span>
                            </td>
                            <td className="p-4">{st.inventory_items?.name || 'N/A'}</td>
                            <td className={`p-4 capitalize text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{st.inventory_items?.category || 'General'}</td>
                            <td className={`p-4 font-bold text-base ${isUnderMin ? 'text-amber-400' : 'text-emerald-400'}`}>
                              {st.quantity} <span className="text-xs font-normal text-slate-400">{st.inventory_items?.unit}</span>
                            </td>
                            <td className="p-4">Q {(st.inventory_items?.average_cost || 0).toFixed(2)}</td>
                            <td className="p-4">
                              {isUnderMin ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/25">⚠️ Crítico</span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">✓ Óptimo</span>
                              )}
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

        {/* ==========================================
            PESTAÑA 2: CATÁLOGO DE INSUMOS
           ========================================== */}
        {activeTab === 'items' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-slate-400">🔍</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Buscar en catálogo de insumos..."
                  className={`w-full pl-11 pr-4 py-3 rounded-xl text-sm border focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all ${
                    darkMode ? 'bg-white/[0.03] border-white/10 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-800 placeholder-slate-400'
                  }`}
                />
              </div>

              {filteredItems.length === 0 ? (
                <div className={`p-12 rounded-3xl text-center border ${darkMode ? 'bg-white/[0.01] border-white/5 text-slate-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                  No hay ítems cargados en el catálogo.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {filteredItems.map(item => (
                    <div key={item.id} className={`p-5 rounded-3xl border flex flex-col justify-between transition-all duration-300 shadow-sm ${
                      darkMode ? 'bg-white/[0.03] border-white/10 hover:border-blue-500/30' : 'bg-white border-slate-200 hover:border-blue-300'
                    }`}>
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="text-base font-bold">{item.name}</h3>
                          <span className={`text-[10px] px-2.5 py-1 rounded-lg uppercase font-black border ${darkMode ? 'bg-blue-500/10 text-blue-300 border-blue-500/20' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                            {item.category}
                          </span>
                        </div>
                        <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Medida: <strong className={darkMode ? 'text-white' : 'text-slate-700'}>{item.unit}</strong></p>
                      </div>

                      <div className={`mt-6 flex justify-between items-center pt-4 border-t text-xs ${darkMode ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                        <span>Costo Prom: <strong className="text-emerald-400 font-bold">Q {item.average_cost.toFixed(2)}</strong></span>
                        <span>Mínimo: <strong className="text-amber-400 font-bold">{item.min_stock_alert}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className={`p-6 rounded-3xl border shadow-xl sticky top-6 ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200'}`}>
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><span>📝</span> Nuevo Insumo</h3>
                <form onSubmit={handleCreateItem} className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Nombre</label>
                    <input type="text" required value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} placeholder="Ej. Filete de Salmón" className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Categoría</label>
                    <input type="text" required value={newItem.category} onChange={e => setNewItem({...newItem, category: e.target.value})} placeholder="Ej. Carnes y Pescados" className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Unidad</label>
                      <input type="text" required value={newItem.unit} onChange={e => setNewItem({...newItem, unit: e.target.value})} placeholder="Ej. Kg" className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Alerta Mínima</label>
                      <input type="number" min="0" required value={newItem.min_stock_alert} onChange={e => setNewItem({...newItem, min_stock_alert: parseFloat(e.target.value) || 0})} className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Costo Inicial (Q)</label>
                    <input type="number" step="0.01" min="0" required value={newItem.average_cost} onChange={e => setNewItem({...newItem, average_cost: parseFloat(e.target.value) || 0})} className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                  </div>
                  <button type="submit" disabled={actionLoading} className="w-full py-3.5 mt-2 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 disabled:opacity-50 transition-all shadow-lg">
                    {actionLoading ? 'Registrando...' : 'Guardar Insumo 📦'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            PESTAÑA 3: BODEGAS
           ========================================== */}
        {activeTab === 'warehouses' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xl font-extrabold tracking-wide">Bodegas y Almacenes Físicos</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {warehouses.map(w => (
                  <div key={w.id} className={`p-6 rounded-3xl border transition-all duration-300 shadow-sm ${darkMode ? 'bg-white/[0.03] border-white/10 hover:border-emerald-500/30' : 'bg-white border-slate-200 hover:border-emerald-300'}`}>
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-lg font-black">{w.name}</h4>
                      <span className={`text-[10px] px-3 py-1 rounded-full uppercase font-black border ${w.department_type === 'restaurant' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'}`}>
                        {w.department_type}
                      </span>
                    </div>
                    <p className={`text-xs font-medium leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{w.location_description || 'Sin ubicación descrita.'}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className={`p-6 rounded-3xl border shadow-xl sticky top-6 ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200'}`}>
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><span>🏢</span> Nueva Bodega</h3>
                <form onSubmit={handleCreateWarehouse} className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Nombre</label>
                    <input type="text" required value={newWarehouse.name} onChange={e => setNewWarehouse({...newWarehouse, name: e.target.value})} placeholder="Ej. Bodega Cocina Principal" className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Departamento</label>
                    <select value={newWarehouse.department_type} onChange={e => setNewWarehouse({...newWarehouse, department_type: e.target.value as Warehouse['department_type']})} className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
                      <option value="general">General</option>
                      <option value="restaurant">Restaurante / Cocina</option>
                      <option value="bar">Bar</option>
                      <option value="maintenance">Mantenimiento</option>
                      <option value="housekeeping">Amas de Llaves</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Ubicación</label>
                    <textarea value={newWarehouse.location_description} onChange={e => setNewWarehouse({...newWarehouse, location_description: e.target.value})} placeholder="Detalles de ubicación..." className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} rows={3} />
                  </div>
                  <button type="submit" disabled={actionLoading} className="w-full py-3.5 mt-2 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 disabled:opacity-50 transition-all shadow-lg">
                    {actionLoading ? 'Registrando...' : 'Guardar Bodega 🏢'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            PESTAÑA 4: PROVEEDORES
           ========================================== */}
        {activeTab === 'suppliers' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-slate-400">🔍</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Buscar proveedor..."
                  className={`w-full pl-11 pr-4 py-3 rounded-xl text-sm border focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all ${
                    darkMode ? 'bg-white/[0.03] border-white/10 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-800 placeholder-slate-400'
                  }`}
                />
              </div>

              {filteredSuppliers.length === 0 ? (
                <div className={`p-12 rounded-3xl text-center border ${darkMode ? 'bg-white/[0.01] border-white/5 text-slate-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                  No hay proveedores registrados.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {filteredSuppliers.map(sup => (
                    <div key={sup.id} className={`p-5 rounded-3xl border flex flex-col justify-between transition-all duration-300 shadow-sm ${darkMode ? 'bg-white/[0.03] border-white/10 hover:border-blue-500/30' : 'bg-white border-slate-200 hover:border-blue-300'}`}>
                      <div>
                        <h4 className="text-lg font-bold">{sup.company_name}</h4>
                        <p className={`text-xs mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Contacto: <strong className={darkMode ? 'text-white' : 'text-slate-700'}>{sup.contact_name || 'N/D'}</strong></p>
                      </div>
                      <div className="mt-5 space-y-1.5 pt-3 border-t dark:border-white/5 border-slate-200 text-xs">
                        <div className="flex items-center gap-2"><span>📞</span> <span className={darkMode ? 'text-slate-300' : 'text-slate-600'}>{sup.phone || 'N/A'}</span></div>
                        <div className="flex items-center gap-2"><span>✉️</span> <span className={darkMode ? 'text-slate-300' : 'text-slate-600'}>{sup.email || 'N/A'}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className={`p-6 rounded-3xl border shadow-xl sticky top-6 ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200'}`}>
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><span>🤝</span> Nuevo Proveedor</h3>
                <form onSubmit={handleCreateSupplier} className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Compañía</label>
                    <input type="text" required value={newSupplier.company_name} onChange={e => setNewSupplier({...newSupplier, company_name: e.target.value})} placeholder="Ej. Alimentos S.A." className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Contacto</label>
                    <input type="text" value={newSupplier.contact_name} onChange={e => setNewSupplier({...newSupplier, contact_name: e.target.value})} placeholder="Ej. Lic. Pérez" className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Teléfono</label>
                      <input type="text" value={newSupplier.phone} onChange={e => setNewSupplier({...newSupplier, phone: e.target.value})} placeholder="5555-4444" className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Email</label>
                      <input type="email" value={newSupplier.email} onChange={e => setNewSupplier({...newSupplier, email: e.target.value})} placeholder="ventas@..." className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                    </div>
                  </div>
                  <button type="submit" disabled={actionLoading} className="w-full py-3.5 mt-2 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 disabled:opacity-50 transition-all shadow-lg">
                    {actionLoading ? 'Registrando...' : 'Guardar Proveedor 🤝'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            PESTAÑA 5: ÓRDENES DE COMPRA
           ========================================== */}
        {activeTab === 'orders' && (
          <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              <div className="lg:col-span-5 space-y-4">
                <div className={`p-6 rounded-3xl border shadow-xl ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200'}`}>
                  <h3 className="text-xl font-black mb-5 flex items-center gap-2"><span>🛒</span> Nueva Orden de Compra</h3>
                  <form onSubmit={handleCreatePurchaseOrder} className="space-y-5">
                    
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Proveedor</label>
                        <select required value={poSupplierId} onChange={e => setPoSupplierId(e.target.value)} className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
                          <option value="">-- Seleccionar Proveedor --</option>
                          {suppliers.map(s => <option key={s.id} value={s.id}>{s.company_name}</option>)}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Bodega Destino</label>
                        <select required value={poWarehouseId} onChange={e => setPoWarehouseId(e.target.value)} className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
                          <option value="">-- Seleccionar Bodega --</option>
                          {warehouses.map(w => <option key={w.id} value={w.id}>{w.name} ({w.department_type})</option>)}
                        </select>
                      </div>
                    </div>

                    <div className={`p-4 rounded-2xl border ${darkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                      <h4 className="text-xs uppercase font-extrabold mb-3 tracking-widest text-slate-400">Agregar Insumo</h4>
                      <div className="space-y-3">
                        <select value={tempLineItem.inventory_item_id} onChange={e => handleItemSelectionChange(e.target.value)} className={`w-full px-3 py-2.5 rounded-lg border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'}`}>
                          <option value="">-- Seleccione artículo --</option>
                          {items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                        </select>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold mb-1 opacity-70">Costo (Q)</label>
                            <input type="number" step="0.01" min="0" value={tempLineItem.unit_cost} onChange={e => setTempLineItem({...tempLineItem, unit_cost: parseFloat(e.target.value) || 0})} className={`w-full px-3 py-2 rounded-lg border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'}`} />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold mb-1 opacity-70">Cantidad</label>
                            <input type="number" min="1" step="0.01" value={tempLineItem.quantity} onChange={e => setTempLineItem({...tempLineItem, quantity: parseFloat(e.target.value) || 1})} className={`w-full px-3 py-2 rounded-lg border text-xs ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'}`} />
                          </div>
                        </div>

                        <button type="button" onClick={addPoLine} className="w-full py-2 rounded-lg text-xs font-bold text-center bg-blue-600/20 text-blue-400 border border-blue-500/30 hover:bg-blue-600 hover:text-white transition-all">
                          + Agregar a la Orden
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs uppercase font-extrabold tracking-widest text-slate-400">Líneas ({poLines.length})</h4>
                      {poLines.length === 0 ? (
                        <p className="text-xs text-slate-500 italic p-3 text-center">Sin líneas agregadas.</p>
                      ) : (
                        <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                          {poLines.map((line, idx) => {
                            const matchingItem = items.find(i => i.id === line.inventory_item_id)
                            return (
                              <div key={idx} className={`p-3 rounded-xl border flex justify-between items-center text-xs ${darkMode ? 'bg-white/[0.01] border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                                <div>
                                  <p className="font-bold">{matchingItem?.name || 'Insumo'}</p>
                                  <p className="text-[10px] text-slate-400">{line.quantity} {matchingItem?.unit} x Q {line.unit_cost.toFixed(2)}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="font-extrabold">Q {(line.quantity * line.unit_cost).toFixed(2)}</span>
                                  <button type="button" onClick={() => removePoLine(idx)} className="text-rose-500 hover:text-rose-400 font-bold px-1.5">✕</button>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    <div className="border-t border-slate-200/40 dark:border-white/5 pt-4 space-y-4">
                      <div className="flex justify-between items-center text-sm font-extrabold">
                        <span>Total de Compra:</span>
                        <span className="text-lg text-emerald-400">Q {poLinesTotal.toFixed(2)}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <button type="submit" onClick={() => setPoStatusDirect('pending')} disabled={actionLoading || poLines.length === 0} className={`w-full py-3 rounded-xl font-bold text-xs border transition-all ${darkMode ? 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-700'}`}>
                          Guardar Pendiente ⏱️
                        </button>
                        <button type="submit" onClick={() => setPoStatusDirect('received')} disabled={actionLoading || poLines.length === 0} className="w-full py-3 rounded-xl font-bold text-xs text-white bg-gradient-to-tr from-emerald-600 to-teal-500 hover:from-emerald-500 shadow-md">
                          Recibir Inmediato 📦
                        </button>
                      </div>
                    </div>

                  </form>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <h2 className="text-xl font-extrabold tracking-wide">Historial de Órdenes de Compra</h2>
                {purchaseOrders.length === 0 ? (
                  <div className={`p-12 rounded-3xl text-center border ${darkMode ? 'bg-white/[0.01] border-white/5 text-slate-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                    No hay órdenes registradas.
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[800px] overflow-y-auto pr-2">
                    {purchaseOrders.map(po => (
                      <div key={po.id} className={`p-5 rounded-3xl border transition-all duration-300 ${darkMode ? 'bg-white/[0.02] border-white/5' : 'bg-white border-slate-200 shadow-sm'}`}>
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b dark:border-white/5 border-slate-200/60">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-black text-sm uppercase">COMP-{po.id.slice(0, 8).toUpperCase()}</span>
                              <span className={`text-[9px] px-2.5 py-0.5 rounded-full font-extrabold uppercase border ${po.status === 'received' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                                {po.status === 'received' ? 'Recibido' : 'Pendiente'}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 mt-1">Fecha: {new Date(po.created_at).toLocaleString()}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Total</p>
                            <p className="text-base font-black text-emerald-400">Q {po.total_amount.toFixed(2)}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 py-3 text-xs">
                          <div><p className="text-slate-400 font-bold">Proveedor:</p><p className="font-extrabold">{po.suppliers?.company_name || 'N/A'}</p></div>
                          <div><p className="text-slate-400 font-bold">Destino:</p><p className="font-extrabold">{po.warehouses?.name || 'N/A'}</p></div>
                        </div>

                        {po.status === 'pending' && (
                          <button type="button" disabled={actionLoading} onClick={() => handleReceivePendingOrder(po)} className="w-full mt-2 py-2.5 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all shadow-md flex items-center justify-center gap-1.5">
                            <span>📦</span> Recibir Mercadería en Almacén
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* ==========================================
            PESTAÑA 6: TRANSFERENCIAS INTERNAS
           ========================================== */}
        {activeTab === 'transfers' && (
          <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
            <div className={`p-8 rounded-3xl border shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
              <h2 className="text-xl font-black mb-2 flex items-center gap-2"><span>🔄</span> Transferencia Interna de Stock</h2>
              <p className={`text-xs mb-6 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Mueva insumos de una bodega central hacia cocinas, bares o departamentos operativos.</p>

              <form onSubmit={handleInternalTransfer} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Bodega Origen</label>
                    <select required value={transferData.source_warehouse_id} onChange={e => setTransferData({...transferData, source_warehouse_id: e.target.value})} className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
                      <option value="">-- Seleccionar Origen --</option>
                      {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Bodega Destino</label>
                    <select required value={transferData.dest_warehouse_id} onChange={e => setTransferData({...transferData, dest_warehouse_id: e.target.value})} className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
                      <option value="">-- Seleccionar Destino --</option>
                      {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Insumo a Transferir</label>
                  <select required value={transferData.inventory_item_id} onChange={e => setTransferData({...transferData, inventory_item_id: e.target.value})} className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
                    <option value="">-- Seleccionar Insumo --</option>
                    {items.map(i => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Cantidad</label>
                  <input type="number" step="0.01" min="0.01" required value={transferData.quantity} onChange={e => setTransferData({...transferData, quantity: parseFloat(e.target.value) || 1})} className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider font-extrabold mb-1.5 opacity-85">Motivo / Notas</label>
                  <textarea value={transferData.notes} onChange={e => setTransferData({...transferData, notes: e.target.value})} placeholder="Ej. Reabastecimiento de turno fin de semana..." className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-slate-950 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`} rows={2} />
                </div>

                <button type="submit" disabled={actionLoading} className="w-full py-3.5 mt-2 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 disabled:opacity-50 transition-all shadow-lg">
                  {actionLoading ? 'Procesando...' : 'Ejecutar Transferencia Interna 🔄'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ==========================================
            PESTAÑA 7: AUDITORÍA Y LOG DE MOVIMIENTOS
           ========================================== */}
        {activeTab === 'movements' && (
          <div className="space-y-4 animate-fadeIn">
            <h2 className="text-xl font-extrabold tracking-wide">Auditoría y Trazabilidad de Movimientos</h2>
            {movements.length === 0 ? (
              <div className={`p-12 rounded-3xl text-center border ${darkMode ? 'bg-white/[0.01] border-white/5 text-slate-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                No hay movimientos registrados en el log de auditoría.
              </div>
            ) : (
              <div className={`rounded-3xl overflow-hidden border shadow-lg ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-xs uppercase tracking-wider font-extrabold ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-slate-100/80 border-slate-200 text-slate-600'}`}>
                        <th className="p-4">Fecha / Hora</th>
                        <th className="p-4">Tipo Movimiento</th>
                        <th className="p-4">Almacén</th>
                        <th className="p-4">Artículo</th>
                        <th className="p-4">Cantidad</th>
                        <th className="p-4">Costo Total</th>
                        <th className="p-4">Notas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/40 dark:divide-white/5 text-sm font-medium">
                      {movements.map((mov) => (
                        <tr key={mov.id} className={`transition-colors ${darkMode ? 'hover:bg-white/[0.01]' : 'hover:bg-slate-50'}`}>
                          <td className="p-4 text-xs text-slate-400">{new Date(mov.created_at).toLocaleString()}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-lg text-[10px] uppercase font-bold border ${
                              mov.movement_type === 'purchase_in' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                              mov.movement_type.includes('transfer') ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            }`}>
                              {mov.movement_type}
                            </span>
                          </td>
                          <td className="p-4 font-bold">{mov.warehouses?.name || 'N/A'}</td>
                          <td className="p-4">{mov.inventory_items?.name || 'N/A'}</td>
                          <td className="p-4 font-bold">{mov.quantity} {mov.inventory_items?.unit}</td>
                          <td className="p-4 text-emerald-400 font-bold">Q {mov.total_cost.toFixed(2)}</td>
                          <td className={`p-4 text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{mov.notes || 'Sin notas'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}
