import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileText, 
  Compass, 
  Target, 
  Map, 
  Briefcase, 
  Terminal, 
  Video, 
  ShieldCheck, 
  Settings 
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';

export const Sidebar = () => {
  const { user } = useAuthStore();

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { label: 'Resume Intelligence', icon: FileText, path: '/resume' },
    { label: 'Career Matching', icon: Compass, path: '/careers' },
    { label: 'Skill Gap Matrix', icon: Target, path: '/skills' },
    { label: 'Learning Roadmap', icon: Map, path: '/roadmap' },
    { label: 'Jobs Engine', icon: Briefcase, path: '/jobs' },
    { label: 'Command Center', icon: Terminal, path: '/ai' },
    { label: 'Mock Interview Studio', icon: Video, path: '/interview' },
    ...(user?.role === 'ADMIN' ? [{ label: 'Admin Observability', icon: ShieldCheck, path: '/admin' }] : []),
    { label: 'Settings', icon: Settings, path: '/settings' },
  ];

  return (
    <aside className="w-64 glass-panel border-r border-slate-200 dark:border-slate-800/80 p-4 flex flex-col justify-between hidden md:flex min-h-[calc(100vh-65px)] transition-colors">
      <div className="space-y-1">
        <div className="px-3 py-2 text-[10px] font-bold text-slate-500 dark:text-slate-400 tracking-wider uppercase">
          Navigation Menu
        </div>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                isActive
                  ? 'bg-purple-600 text-white shadow-md font-semibold dark:bg-gradient-to-r dark:from-purple-900/70 dark:to-indigo-900/50 dark:text-purple-300 dark:border dark:border-purple-500/40'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50'
              }`
            }
          >
            <item.icon className="w-4 h-4" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>

      <div className="glass-card p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/50 space-y-2">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Services Active</span>
        </div>
        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
          Career navigation, benchmarking, and roadmap engines operating.
        </p>
      </div>
    </aside>
  );
};
