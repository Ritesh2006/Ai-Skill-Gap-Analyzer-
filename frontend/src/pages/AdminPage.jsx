import React, { useState, useEffect } from 'react';
import { ShieldCheck, Users, Cpu, FileText, Zap, Activity, Search, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { Pagination } from '../components/ui/Pagination';
import { api } from '../lib/api';

export const AdminPage = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const itemsPerPage = 5;

  const fetchAnalytics = async () => {
    setIsLoading(true);
    try {
      const data = await api.getAdminAnalytics();
      setAnalytics(data);
    } catch (err) {
      console.warn('Analytics load error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const traces = analytics?.recent_traces || [];
  const filteredTraces = traces.filter((trace) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      (trace.agentName || '').toLowerCase().includes(q) ||
      (trace.task || '').toLowerCase().includes(q) ||
      (trace.user || '').toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredTraces.length / itemsPerPage));
  const paginatedTraces = filteredTraces.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-8 transition-colors pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center space-x-3">
            <ShieldCheck className="w-6 h-6 text-amber-500" />
            <span>Admin Observability &amp; Live Telemetry</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Real-time runtime metrics from persistent backend databases and live LLM invocation traces.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-full text-xs font-bold text-emerald-600 dark:text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          <span>{analytics?.database_engine || 'Syncing Engine...'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 bg-white dark:bg-slate-900/60 shadow-sm">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-bold uppercase">
            <span>Registered Users</span>
            <Users className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white">{analytics?.active_users ?? 0}</div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">Verified DB records</div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 bg-white dark:bg-slate-900/60 shadow-sm">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-bold uppercase">
            <span>Live AI Invocations</span>
            <Cpu className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white">{analytics?.ai_agent_invocations ?? 0}</div>
          <div className="text-[11px] text-cyan-700 dark:text-cyan-400 font-bold">Avg Latency: {analytics?.avg_latency_ms ?? 0}ms</div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 bg-white dark:bg-slate-900/60 shadow-sm">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-bold uppercase">
            <span>Resumes &amp; Interviews</span>
            <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
            {(analytics?.total_resumes_parsed ?? 0) + (analytics?.interviews_conducted ?? 0)}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
            {analytics?.total_resumes_parsed ?? 0} Resumes · {analytics?.interviews_conducted ?? 0} Interviews
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 bg-white dark:bg-slate-900/60 shadow-sm">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-bold uppercase">
            <span>Tokens Tracked</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white">{(analytics?.total_tokens ?? 0).toLocaleString()}</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            Error Rate: {analytics?.agent_failure_rate || '0.0%'}
          </div>
        </div>
      </div>

      <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
            <Activity className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>Live Multi-Agent Execution Traces</span>
          </h3>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <div className="flex items-center space-x-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 px-2.5 py-1 rounded-xl text-xs">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Filter live traces..."
                className="bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none w-40"
              />
            </div>

            <button
              onClick={fetchAnalytics}
              disabled={isLoading}
              title="Refresh Telemetry"
              className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-purple-600"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-100 dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">Agent</th>
                <th className="p-3.5">Task Executed</th>
                <th className="p-3.5">User</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Latency</th>
                <th className="p-3.5">Tokens</th>
                <th className="p-3.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900/50">
              {paginatedTraces.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    {isLoading ? 'Loading live telemetry...' : 'No live AI executions recorded yet. Generate an interview, mind map, or skill gap audit to record real traces.'}
                  </td>
                </tr>
              ) : (
                paginatedTraces.map((trace) => (
                  <tr key={trace.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="p-3.5 font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                      <Cpu className="w-3.5 h-3.5 text-purple-600 dark:text-cyan-400 shrink-0" />
                      <span>{trace.agentName}</span>
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-300 max-w-xs truncate">{trace.task}</td>
                    <td className="p-3.5 font-medium">{trace.user}</td>
                    <td className="p-3.5">
                      <span
                        className={`inline-flex items-center space-x-1 font-bold px-2 py-0.5 rounded-full border text-[10px] ${
                          trace.status === 'SUCCESS'
                            ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800'
                            : 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800'
                        }`}
                      >
                        {trace.status === 'SUCCESS' ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                        <span>{trace.status}</span>
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-[11px]">{trace.latency}</td>
                    <td className="p-3.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">{trace.tokens}</td>
                    <td className="p-3.5 text-slate-400 text-[11px]">
                      {trace.timestamp && !Number.isNaN(Date.parse(trace.timestamp))
                        ? new Date(trace.timestamp).toLocaleTimeString()
                        : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filteredTraces.length > itemsPerPage && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredTraces.length}
            itemsPerPage={itemsPerPage}
            onPageChange={(p) => setCurrentPage(p)}
          />
        )}
      </div>
    </div>
  );
};
