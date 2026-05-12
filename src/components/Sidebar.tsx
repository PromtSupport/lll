import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Lock, Shield, CheckSquare, Calendar, MessageSquare, Menu, X, LogOut, Webhook } from 'lucide-react';
import { auth } from '../firebase';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useWorkspace } from '../contexts/WorkspaceContext';

const navItems = [
  { icon: LayoutDashboard, label: 'Аналитика', path: '/' },
  { icon: Shield, label: 'Команда', path: '/team' },
  { icon: Lock, label: 'Сейф', path: '/safe' },
  { icon: CheckSquare, label: 'Задачи', path: '/tasks' },
  { icon: Calendar, label: 'График', path: '/calendar' },
  { icon: MessageSquare, label: 'Связь', path: '/messages' },
  { icon: Webhook, label: 'Интеграции', path: '/integrations' },
];

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const { currentWorkspace } = useWorkspace();

  const handleSignOut = () => auth.signOut();

  return (
    <>
      {/* Mobile Toggle */}
      <button 
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-black border border-zinc-800 text-white rounded-sm"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Sidebar */}
      <AnimatePresence>
        {(isOpen || window.innerWidth >= 1024) && (
          <motion.div
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className={cn(
              "fixed inset-y-0 left-0 z-40 w-64 border-r border-zinc-800 bg-zinc-950 font-sans flex flex-col items-start",
              !isOpen && "hidden lg:flex"
            )}
          >
            {/* Brand Logo */}
            <div className="w-full p-6 flex flex-col gap-4 border-b border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-white rounded flex items-center justify-center">
                  <div className="w-4 h-4 bg-black rotate-45"></div>
                </div>
                <span className="font-bold tracking-tight text-lg text-white">WorkSpace</span>
              </div>
              <div className="text-xs font-mono text-zinc-500 bg-black py-1.5 px-3 rounded border border-zinc-800 uppercase truncate">
                 {currentWorkspace?.name || 'ОЖИДАНИЕ...'}
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 w-full px-4 py-4 space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className={({ isActive }) => cn(
                    "flex items-center gap-3 px-3 py-2 transition-colors group rounded-lg",
                    isActive ? "bg-zinc-800 text-white font-medium" : "text-zinc-400 hover:text-white"
                  )}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm">{item.label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="w-full p-4 border-t border-zinc-800">
              <button 
                onClick={handleSignOut}
                className="flex items-center gap-3 px-3 py-2 text-zinc-400 hover:text-red-400 transition-colors w-full rounded-lg hover:bg-zinc-800"
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm">Выход</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
