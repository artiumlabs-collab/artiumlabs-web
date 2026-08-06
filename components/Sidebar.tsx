'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export default function Sidebar({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()

  // No mostrar la barra lateral si estamos en la página de login
  if (pathname === '/login') {
    return <>{children}</>
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const menuItems = [
    { name: '📊 Dashboard Admin', href: '/admin/dashboard' },
    { name: '🏨 Recepción / Habitaciones', href: '/reception' },
    { name: '🍽️ Restaurante (Comandas)', href: '/restaurant/orders' },
    { name: '📦 Inventarios y Almacenes', href: '/inventory' },
    { name: '💰 Finanzas y Caja', href: '/finance' },
    { name: '🎉 Gestión de Eventos', href: '/events' },
    { name: '🧗 Actividades y Tours', href: '/activities' },
  ]

  return (
    <div className="min-h-screen bg-gray-900 text-white flex">
      {/* Barra Lateral fija */}
      <aside className="w-64 bg-gray-950 border-r border-gray-800 flex flex-col justify-between hidden md:flex">
        <div>
          <div className="p-6 border-b border-gray-800">
            <h2 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              🏨 Hotel ERP Suite
            </h2>
            <p className="text-xs text-gray-500 mt-1">Gestión Integral</p>
          </div>
          <nav className="p-4 space-y-1">
            {menuItems.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block px-4 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive 
                      ? 'bg-indigo-600 text-white shadow-lg' 
                      : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  {item.name}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-gray-800">
          <button
            onClick={handleLogout}
            className="w-full text-left px-4 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition"
          >
            🚪 Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Contenido Principal Dinámico */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
