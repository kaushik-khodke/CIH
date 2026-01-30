import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  FileText,
  LogOut,
  ShieldCheck,
  MessageCircle,
  User,
  Home,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/hooks/useAuth'
import Dock, { DockItemData } from './Dock'

interface NavbarProps {
  isVisible?: boolean
}

export function Navbar({ isVisible = true }: NavbarProps) {
  const { user, role, signOut } = useAuth()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const dockItems: DockItemData[] = useMemo(() => {
    const items: DockItemData[] = []

    // Home - Always visible
    items.push({
      icon: <Home className="w-6 h-6 text-slate-400" />,
      label: t('nav.home', 'Home'),
      onClick: () => navigate('/'),
      className: pathname === '/' ? 'ring-2 ring-slate-500' : '',
    })

    // Dashboard - always shown when logged in
    if (user) {
      items.push({
        icon: <Activity className="w-6 h-6 text-blue-400" />,
        label: t('nav.dashboard', 'Dashboard'),
        onClick: () => navigate('/dashboard'),
        className: pathname === '/dashboard' ? 'ring-2 ring-blue-500' : '',
      })
    }

    // Role-specific items
    if (role === 'doctor') {
      items.push({
        icon: <ShieldCheck className="w-6 h-6 text-green-400" />,
        label: t('doctor.scan', 'Scan'),
        onClick: () => navigate('/doctor/scan'),
        className: pathname.startsWith('/doctor/scan') ? 'ring-2 ring-green-500' : '',
      })
    }

    if (role === 'patient') {
      items.push({
        icon: <ShieldCheck className="w-6 h-6 text-purple-400" />,
        label: t('nav.consents', 'Consents'),
        onClick: () => navigate('/patient/consent'),
        className: pathname.startsWith('/patient/consent') ? 'ring-2 ring-purple-500' : '',
      })
      items.push({
        icon: <FileText className="w-6 h-6 text-indigo-400" />,
        label: t('nav.records', 'Records'),
        onClick: () => navigate('/patient/records'),
        className: pathname.startsWith('/patient/records') ? 'ring-2 ring-indigo-500' : '',
      })
      items.push({
        icon: <MessageCircle className="w-6 h-6 text-blue-400" />,
        label: t('nav.chat', 'Chat'),
        onClick: () => navigate('/patient/chat'),
        className: pathname.startsWith('/patient/chat') ? 'ring-2 ring-blue-500' : '',
      })
    }

    // Show login/signup for non-authenticated users
    if (!user) {
      items.push({
        icon: <User className="w-6 h-6 text-blue-400" />,
        label: 'Login',
        onClick: () => navigate('/login'),
        className: pathname === '/login' ? 'ring-2 ring-blue-500' : '',
      })
      items.push({
        icon: <User className="w-6 h-6 text-green-400" />,
        label: 'Sign Up',
        onClick: () => navigate('/signup'),
        className: pathname === '/signup' ? 'ring-2 ring-green-500' : '',
      })
    }

    // Logout button for authenticated users
    if (user) {
      items.push({
        icon: <LogOut className="w-6 h-6 text-red-400" />,
        label: 'Logout',
        onClick: () => signOut(),
      })
    }

    return items
  }, [user, role, pathname, navigate, signOut, t])

  if (!isVisible) return null

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 flex justify-center pb-2">
      <Dock
        items={dockItems}
        magnification={70}
        distance={200}
        panelHeight={68}
        baseItemSize={50}
      />
    </div>
  )
}
