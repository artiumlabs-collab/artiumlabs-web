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

interface CashRegister {
  id: string
  name: string
}

interface CashShift {
  id: string
  initial_cash: number
  final_cash?: number
  status: string
  opened_at: string
  cash_registers: { name: string } | null
  users: { full_name: string } | null
}

interface Transaction {
  id: string
  type: string
  category: string
  amount: number
  payment_method: string
  description?: string
  created_at: string
}

export default function FinanceDashboardPage() {
  const [user, setUser] = useState<UserData | null>(null)
  const [registers, setRegisters] = useState<CashRegister[]>([])
  const [activeShift, setActiveShift] = useState<CashShift | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'shift' | 'transactions' | 'new-tx'>('shift')
  const [darkMode, setDarkMode] = useState(true)

  const [selectedRegister, setSelectedRegister] = useState('')
  const [initialCash, setInitialCash] = useState('')

  const [txType, setTxType] = useState('income')
  const [txCategory, setTxCategory] = useState('Venta General')
  const [txAmount, setTxAmount] = useState('')
  const [txPaymentMethod, setTxPaymentMethod] = useState('cash')
  const [txDescription, setTxDescription] = useState('')

  const router = useRouter()

  const loadFinanceData = useCallback(async (tenantId: string, userId: string) => {
    const { data: regData } = await supabase
      .from('cash_registers')
      .select('*')
      .eq('tenant_id', tenantId)

    setRegisters((regData as CashRegister[]) || [])

    const { data: shiftData } = await supabase
      .from('cash_shifts')
      .select('id, initial_cash, final_cash, status, opened_at, cash_registers(name), users(full_name)')
      .eq('tenant_id', tenantId)
      .eq('user_id', userId)
      .eq('status', 'open')
      .maybeSingle()

    setActiveShift(shiftData as unknown as CashShift)

    const { data: txData } = await supabase
      .from('transactions')
      .select('id, type, category, amount, payment_method, description, created_at')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(20)

    setTransactions((txData as Transaction[]) || [])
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
      await loadFinanceData(userData.tenant_id, userData.id)
      setLoading(false)
    }

    init()
  }, [router, loadFinanceData])

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    const cash = parseFloat(initialCash)
    if (isNaN(cash)) {
      alert('Ingresa un monto inicial valido.')
      return
    }

    try {
      const { error } = await supabase
        .from('cash_shifts')
        .insert({
          tenant_id: user.tenant_id,
          cash_register_id: selectedRegister,
          user_id: user.id,
          initial_cash: cash,
          status: 'open'
        })

      if (error) throw error

      alert('¡Turno de caja abierto con exito!')
      setInitialCash('')
      setSelectedRegister('')
      await loadFinanceData(user.tenant_id, user.id!)
    } catch (err: unknown) {
      const errorObj = err as Error
      alert('Error al abrir turno: ' + errorObj.message)
    }
  }

  const handleCloseShift = async () => {
    if (!activeShift || !user) return

    const finalAmountStr = prompt('Ingresa el efectivo final contado en caja (Q):')
    if (finalAmountStr === null) return

    const finalAmount = parseFloat(finalAmountStr)
    if (isNaN(finalAmount)) {
      alert('Monto invalido.')
      return
    }

    try {
      const { error } = await supabase
        .from('cash_shifts')
        .update({
          final_cash: finalAmount,
          closed_at: new Date().toISOString(),
          status: 'closed'
        })
        .eq('id', activeShift.id)

      if (error) throw error

      alert('¡Turno de caja cerrado correctamente!')
      setActiveShift(null)
      await loadFinanceData(user.tenant_id, user.id!)
    } catch (err: unknown) {
      const errorObj = err as Error
      alert('Error al cerrar turno: ' + errorObj.message)
    }
  }

  const handleTransactionSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    const amt = parseFloat(txAmount)
    if (isNaN(amt)) {
      alert('Ingresa un monto valido.')
      return
    }

    try {
      const { error } = await supabase
        .from('transactions')
        .insert({
          tenant_id: user.tenant_id,
          cash_shift_id: activeShift ? activeShift.id : null,
          created_by: user.id,
          type: txType,
          category: txCategory,
          amount: amt,
          payment_method: txPaymentMethod,
          description: txDescription
        })

      if (error) throw error

      alert('¡Transaccion registrada con exito!')
      setTxAmount('')
      setTxDescription('')
      setTxCategory('Venta General')
      setActiveTab('transactions')
      await loadFinanceData(user.tenant_id, user.id!)
    } catch (err: unknown) {
      const errorObj = err as Error
      alert('Error al registrar transaccion: ' + errorObj.message)
    }
  }

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-100 text-slate-800'}`}>
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium tracking-wide">Cargando modulo financiero...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 p-4 sm:p-8 relative overflow-hidden ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Fondo Ambiental Dinámico de Lujo */}
      <div className={`absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[140px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-emerald-900/10' : 'bg-emerald-300/30'}`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[160px] pointer-events-none transition-all duration-700 ${darkMode ? 'bg-blue-900/10' : 'bg-blue-300/20'}`} />

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        
        {/* Cabecera / Header Glassmorphism */}
        <header className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 rounded-3xl backdrop-blur-2xl border transition-all duration-500 shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/70 border-slate-200/80 shadow-slate-200/50'}`}>
          <div className="flex items-center space-x-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-md ${darkMode ? 'bg-gradient-to-tr from-emerald-600 to-blue-500 text-white' : 'bg-gradient-to-tr from-emerald-500 to-blue-400 text-white'}`}>
              💰
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Finanzas y Caja</h1>
              <p className={`text-xs sm:text-sm mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Control de turnos, ingresos, gastos y transacciones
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
            onClick={() => setActiveTab('shift')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'shift' 
                ? (darkMode ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/25' : 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            ⏱️ Turno de Caja
          </button>
          <button 
            onClick={() => setActiveTab('transactions')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'transactions' 
                ? (darkMode ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/25' : 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            📋 Historial de Transacciones
          </button>
          <button 
            onClick={() => setActiveTab('new-tx')}
            className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeTab === 'new-tx' 
                ? (darkMode ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/25' : 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20')
                : (darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50')
            }`}
          >
            ➕ Registrar Transacción / Gasto
          </button>
        </div>

        {/* VISTA 1: TURNO DE CAJA */}
        {activeTab === 'shift' && (
          <div className={`max-w-xl p-8 rounded-3xl backdrop-blur-xl border shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/80 border-slate-200'}`}>
            <h2 className="text-xl font-semibold mb-6 tracking-wide">Estado del Turno de Caja</h2>
            
            {activeShift ? (
              <div className="space-y-5">
                <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                  <p className="font-bold mb-2 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                    Tienes un turno abierto
                  </p>
                  <p className={`text-sm mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Caja: <strong className={darkMode ? 'text-white' : 'text-slate-900'}>{(activeShift.cash_registers as { name: string })?.name || 'Caja General'}</strong></p>
                  <p className={`text-sm mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Efectivo Inicial: <strong className="text-emerald-500 dark:text-emerald-400">Q {activeShift.initial_cash}</strong></p>
                  <p className={`text-sm ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Apertura: <strong className={darkMode ? 'text-white' : 'text-slate-900'}>{new Date(activeShift.opened_at).toLocaleString()}</strong></p>
                </div>
                <button 
                  onClick={handleCloseShift}
                  className="w-full py-3.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 shadow-lg shadow-rose-500/25 active:scale-[0.98] transition-all"
                >
                  Cerrar Turno de Caja 🔒
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>No tienes ningún turno de caja activo en este momento. Abre uno para empezar a registrar operaciones asociadas.</p>
                
                {registers.length === 0 ? (
                  <div className={`p-4 rounded-2xl border text-xs ${darkMode ? 'bg-amber-950/20 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                    No hay cajas registradoras creadas. Agrégalas en la tabla `cash_registers` de Supabase.
                  </div>
                ) : (
                  <form onSubmit={handleOpenShift} className="space-y-5 pt-2">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Seleccionar Caja Registradora</label>
                      <select 
                        required 
                        value={selectedRegister} 
                        onChange={e => setSelectedRegister(e.target.value)}
                        className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-[#0b0f19] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                      >
                        <option value="">-- Selecciona una caja --</option>
                        {registers.map(r => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Efectivo Inicial en Caja (Q)</label>
                      <input 
                        type="number" 
                        step="0.01" 
                        required 
                        value={initialCash} 
                        onChange={e => setInitialCash(e.target.value)} 
                        placeholder="Ej. 500.00"
                        className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                      />
                    </div>

                    <button 
                      type="submit" 
                      className="w-full py-3.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all"
                    >
                      Abrir Turno de Caja 🔓
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        {/* VISTA 2: HISTORIAL DE TRANSACCIONES */}
        {activeTab === 'transactions' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold tracking-wide">Transacciones Recientes (Ingresos y Gastos)</h2>
            {transactions.length === 0 ? (
              <div className={`p-8 rounded-3xl backdrop-blur-xl border text-center ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-white/70 border-slate-200 text-slate-500'}`}>
                No hay transacciones financieras registradas todavía.
              </div>
            ) : (
              <div className={`rounded-3xl overflow-hidden backdrop-blur-xl border shadow-sm ${darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-white/80 border-slate-200'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-xs uppercase tracking-wider font-semibold ${darkMode ? 'bg-white/[0.02] border-white/10 text-slate-400' : 'bg-slate-100/80 border-slate-200 text-slate-600'}`}>
                        <th className="p-4">Tipo</th>
                        <th className="p-4">Categoría</th>
                        <th className="p-4">Descripción</th>
                        <th className="p-4">Método de Pago</th>
                        <th className="p-4">Monto</th>
                        <th className="p-4">Fecha</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/40 dark:divide-white/5 text-sm">
                      {transactions.map((tx) => (
                        <tr key={tx.id} className={`transition-colors ${darkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50'}`}>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-lg text-xs uppercase font-semibold border ${
                              tx.type === 'income' 
                                ? (darkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : 'bg-emerald-100 border-emerald-200 text-emerald-800') 
                                : (darkMode ? 'bg-rose-500/10 border-rose-500/20 text-rose-300' : 'bg-rose-100 border-rose-200 text-rose-800')
                            }`}>
                              {tx.type === 'income' ? 'Ingreso' : 'Gasto'}
                            </span>
                          </td>
                          <td className="p-4 font-medium">{tx.category}</td>
                          <td className={`p-4 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{tx.description || 'Sin descripción'}</td>
                          <td className={`p-4 capitalize ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>{tx.payment_method.replace('_', ' ')}</td>
                          <td className={`p-4 font-bold ${tx.type === 'income' ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}`}>
                            {tx.type === 'income' ? '+' : '-'} Q {tx.amount}
                          </td>
                          <td className={`p-4 text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{new Date(tx.created_at).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VISTA 3: REGISTRAR TRANSACCIÓN */}
        {activeTab === 'new-tx' && (
          <div className={`max-w-2xl p-8 rounded-3xl backdrop-blur-xl border shadow-xl ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white/80 border-slate-200'}`}>
            <h2 className="text-xl font-semibold mb-6 tracking-wide">Registrar Movimiento Financiero</h2>
            <form onSubmit={handleTransactionSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Tipo de Transacción</label>
                  <select 
                    value={txType} 
                    onChange={e => setTxType(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-[#0b0f19] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  >
                    <option value="income">Ingreso (Income)</option>
                    <option value="expense">Gasto (Expense)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Método de Pago</label>
                  <select 
                    value={txPaymentMethod} 
                    onChange={e => setTxPaymentMethod(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-[#0b0f19] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  >
                    <option value="cash">Efectivo (Cash)</option>
                    <option value="card">Tarjeta (Card)</option>
                    <option value="transfer">Transferencia</option>
                    <option value="nfc_charge">Cobro NFC</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Categoría</label>
                <input 
                  type="text" 
                  required 
                  value={txCategory} 
                  onChange={e => setTxCategory(e.target.value)} 
                  placeholder="Ej. Hospedaje, Restaurante, Proveedores..."
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Monto (Q)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  required 
                  value={txAmount} 
                  onChange={e => setTxAmount(e.target.value)} 
                  placeholder="0.00"
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Descripción / Notas</label>
                <textarea 
                  value={txDescription} 
                  onChange={e => setTxDescription(e.target.value)} 
                  placeholder="Detalle o número de factura opcional..."
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  rows={2}
                />
              </div>

              <button 
                type="submit" 
                className="w-full py-3.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all"
              >
                Guardar Transacción 💳
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  )
}
