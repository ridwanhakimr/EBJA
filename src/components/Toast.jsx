import { useEffect, useState } from 'react'
import { 
  CheckCircle, 
  WarningCircle, 
  Info 
} from '@phosphor-icons/react'

export default function Toast({ message, type = 'info', onClose }) {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // Animate in
    setTimeout(() => setIsVisible(true), 10)

    // Auto close after 3 seconds
    const timer = setTimeout(() => {
      setIsVisible(false)
      setTimeout(onClose, 300)
    }, 3000)

    return () => clearTimeout(timer)
  }, [onClose])

  const colors = {
    error: 'bg-red-600 text-white shadow-red-500/20',
    success: 'bg-emerald-600 text-white shadow-emerald-500/20',
    info: 'bg-slate-800 text-white shadow-slate-500/20',
  }

  const icons = {
    error: <WarningCircle size={20} weight="fill" />,
    success: <CheckCircle size={20} weight="fill" />,
    info: <Info size={20} weight="fill" />,
  }

  return (
    <div
      className={`
        flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg
        transform transition-all duration-300
        ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
        ${colors[type]}
        text-sm font-medium
      `}
    >
      {icons[type]}
      <span>{message}</span>
    </div>
  )
}
