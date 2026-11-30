import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Compass, Bell, LogOut, Shield, Sun, Moon, 
  Check, CheckCheck, Trash2, GitBranch, FileText, Briefcase, Video, ExternalLink, Terminal
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useThemeStore } from '../../store/useThemeStore';
import { useCareerStore } from '../../store/useCareerStore';

export const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const { resumeAnalysis, latestInterview, skillGap, targetRole } = useCareerStore();
  const isLanding = location.pathname === '/';

  const [showNotifications, setShowNotifications] = useState(false);
  const [filter, setFilter] = useState('all');
  const [readIds, setReadIds] = useState({});
  const [cleared, setCleared] = useState(false);
  const dropdownRef = useRef(null);

  const notifications = React.useMemo(() => {
    if (cleared) return [];
    const items = [];
    if (latestInterview) {
      items.push({
        id: `iv-${latestInterview.id}`,
        title: 'Interview Report Ready',
        message: `${latestInterview.target_role}: Overall readiness scored ${Math.round(latestInterview.overall_score)}%.`,
        time: 'Completed',
        read: Boolean(readIds[`iv-${latestInterview.id}`]),
        type: 'interview',
        link: '/interview',
      });
    }
    if (resumeAnalysis) {
      items.push({
        id: `res-${resumeAnalysis.id}`,
        title: 'Resume ATS Audit Complete',
        message: `${resumeAnalysis.filename} scored ${Math.round(resumeAnalysis.ats_score)}/100 ATS alignment.`,
        time: 'Verified',
        read: Boolean(readIds[`res-${resumeAnalysis.id}`]),
        type: 'resume',
        link: '/resume',
      });
    }
    if (skillGap) {
      items.push({
        id: `sg-${skillGap.target_role}`,
        title: 'Skill Gap Matrix Updated',
        message: `${skillGap.target_role}: ${Math.round(skillGap.current_readiness)}% readiness calibrated.`,
        time: 'Live AI',
        read: Boolean(readIds[`sg-${skillGap.target_role}`]),
        type: 'mindmap',
        link: '/skills',
      });
    }
    if (items.length === 0) {
      items.push({
        id: 'welcome-live',
        title: 'Live AI Studio Ready',
        message: `Generate live ${targetRole || 'technical'} interview questions or mind maps on demand.`,
        time: 'Now',
        read: Boolean(readIds['welcome-live']),
        type: 'interview',
        link: '/interview',
      });
    }
    return items;
  }, [cleared, latestInterview, resumeAnalysis, skillGap, targetRole, readIds]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifications]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllAsRead = () => {
    const next = { ...readIds };
    notifications.forEach((n) => {
      next[n.id] = true;
    });
    setReadIds(next);
  };

  const clearAllNotifications = () => {
    setCleared(true);
  };

  const handleNotificationClick = (item) => {
    setReadIds(prev => ({ ...prev, [item.id]: true }));
    setShowNotifications(false);
    navigate(item.link);
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'mindmap':
        return <GitBranch className="w-4 h-4 text-cyan-500" />;
      case 'resume':
        return <FileText className="w-4 h-4 text-purple-500" />;
      case 'job':
        return <Briefcase className="w-4 h-4 text-emerald-500" />;
      case 'interview':
        return <Video className="w-4 h-4 text-amber-500" />;
      default:
        return <Compass className="w-4 h-4 text-purple-500" />;
    }
  };

  const filteredNotifications = filter === 'unread' 
    ? notifications.filter(n => !n.read) 
    : notifications;

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-slate-200 dark:border-slate-800/80 px-6 py-3.5 flex items-center justify-between transition-colors">
      {/* Brand Logo */}
      <Link to="/" className="flex items-center space-x-3 group">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-500 to-cyan-400 p-0.5 shadow-lg group-hover:shadow-purple-500/30 transition-all">
          <div className="w-full h-full bg-slate-900 dark:bg-slate-950 rounded-[10px] flex items-center justify-center">
            <Compass className="w-5 h-5 text-purple-400 group-hover:rotate-45 transition-transform duration-300" />
          </div>
        </div>
        <div>
          <div className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-slate-900 via-purple-900 to-indigo-800 dark:from-white dark:via-slate-200 dark:to-purple-300 bg-clip-text text-transparent">
            AI Career Navigator
          </div>
          <div className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 tracking-wider uppercase">
            AI Career Platform v1.0
          </div>
        </div>
      </Link>

      {/* Navigation Links for Public vs Dashboard */}
      {isLanding ? (
        <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-700 dark:text-slate-300">
          <a href="#features" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">Features</a>
          <a href="#agents" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">AI Agents</a>
          <a href="#interview" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">Live Interviewer</a>
        </nav>
      ) : null}

      {/* Quick Actions & Theme Toggle */}
      <div className="flex items-center space-x-3">
        {/* Dark/Light Theme Toggle Switch */}
        <button
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700/60 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:text-purple-600 dark:hover:text-cyan-400 hover:border-purple-400 dark:hover:border-cyan-400 transition-all shadow-sm flex items-center space-x-1.5 text-xs font-semibold"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400 animate-spin-slow" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-indigo-600" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>

        {user ? (
          <>
            <Link
              to="/ai"
              className="flex items-center space-x-2 bg-purple-100 dark:bg-purple-900/40 hover:bg-purple-200 dark:hover:bg-purple-900/70 border border-purple-300 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-sm transition-all"
            >
              <Terminal className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span className="hidden sm:inline">Command Center</span>
            </Link>

            {/* Notification Bell with Badge & Interactive Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setShowNotifications(prev => !prev)}
                className={`relative p-2.5 rounded-xl border transition-all ${
                  showNotifications
                    ? 'bg-purple-100 dark:bg-purple-950/60 border-purple-400 dark:border-purple-500 text-purple-700 dark:text-cyan-400'
                    : 'border-slate-300 dark:border-slate-700/60 bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-purple-600 dark:hover:text-cyan-400'
                }`}
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white font-extrabold text-[10px] flex items-center justify-center shadow-md animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Drawer */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  {/* Dropdown Header */}
                  <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60">
                    <div className="flex items-center space-x-2">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-white">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-600/40">
                          {unreadCount} new
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 text-xs">
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllAsRead}
                          className="text-purple-600 dark:text-cyan-400 hover:underline flex items-center space-x-1 font-semibold"
                          title="Mark all as read"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span className="text-[11px]">Mark read</span>
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button
                          onClick={clearAllNotifications}
                          className="text-slate-400 hover:text-rose-500 transition-colors p-1"
                          title="Clear all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Filter Tabs */}
                  <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs px-4 pt-2 bg-slate-50/50 dark:bg-slate-950/40">
                    <button
                      onClick={() => setFilter('all')}
                      className={`pb-2 px-3 font-bold border-b-2 transition-all ${
                        filter === 'all'
                          ? 'border-purple-600 text-purple-600 dark:text-cyan-400 dark:border-cyan-400'
                          : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
                      }`}
                    >
                      All ({notifications.length})
                    </button>
                    <button
                      onClick={() => setFilter('unread')}
                      className={`pb-2 px-3 font-bold border-b-2 transition-all ${
                        filter === 'unread'
                          ? 'border-purple-600 text-purple-600 dark:text-cyan-400 dark:border-cyan-400'
                          : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
                      }`}
                    >
                      Unread ({unreadCount})
                    </button>
                  </div>

                  {/* Notification List */}
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                    {filteredNotifications.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1">
                        <Check className="w-8 h-8 mx-auto text-emerald-500 mb-2 opacity-60" />
                        <div className="font-bold text-slate-700 dark:text-slate-300">You're all caught up!</div>
                        <div>No unread notifications at the moment.</div>
                      </div>
                    ) : (
                      filteredNotifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => handleNotificationClick(n)}
                          className={`p-3.5 flex items-start space-x-3 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                            !n.read ? 'bg-purple-50/40 dark:bg-purple-950/20' : ''
                          }`}
                        >
                          <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                            {getNotificationIcon(n.type)}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-0.5">
                              <span className={`text-xs font-bold truncate ${!n.read ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                                {n.title}
                              </span>
                              <span className="text-[10px] text-slate-400 whitespace-nowrap ml-2">{n.time}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                              {n.message}
                            </p>
                          </div>

                          {!n.read && (
                            <span className="w-2 h-2 rounded-full bg-purple-600 dark:bg-cyan-400 shrink-0 mt-1.5" />
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Dropdown Footer */}
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-950/80 text-center border-t border-slate-200 dark:border-slate-800 text-[11px] font-bold text-purple-600 dark:text-cyan-400">
                    <Link to="/ai" onClick={() => setShowNotifications(false)} className="hover:underline flex items-center justify-center space-x-1">
                      <span>Open AI Command Center</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Capsule */}
            <div className="flex items-center space-x-3 pl-3 border-l border-slate-300 dark:border-slate-800">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-md">
                {(user.full_name || user.email || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="hidden md:block text-left">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-200">{user.full_name || user.email}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                  <span>{user.role}</span>
                  {user.role === 'ADMIN' && <Shield className="w-3 h-3 text-amber-500 inline" />}
                </div>
              </div>
              <button
                onClick={logout}
                title="Logout"
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center space-x-3">
            <Link
              to="/login"
              className="text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-purple-600 dark:hover:text-purple-400 px-3 py-1.5 transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/onboarding"
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-extrabold text-xs px-4 py-2 rounded-xl shadow-md transition-all"
            >
              Get Started
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};
