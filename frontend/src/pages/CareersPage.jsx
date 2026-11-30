import React, { useState, useEffect } from 'react';
import { Compass, Search, ArrowRight, DollarSign, TrendingUp, CheckCircle2, Target, RefreshCw, AlertCircle } from 'lucide-react';
import { Pagination } from '../components/ui/Pagination';
import { useNavigate } from 'react-router-dom';
import { useCareerStore } from '../store/useCareerStore';
import { api } from '../lib/api';

export const CareersPage = () => {
  const navigate = useNavigate();
  const { targetRole, setTargetRole } = useCareerStore();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [careers, setCareers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const itemsPerPage = 3;

  const fetchCareers = async (refresh = false) => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await api.getCareers(targetRole, refresh);
      setCareers(Array.isArray(data) ? data : []);
      setCurrentPage(1);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load AI career recommendations.');
      setCareers([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCareers(false);
  }, [targetRole]);

  const filteredCareers = careers.filter((career) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (career.title || '').toLowerCase().includes(q) ||
      (career.why_this_career || '').toLowerCase().includes(q) ||
      (career.required_skills || []).some((s) => s.toLowerCase().includes(q));
    const matchesDiff = selectedDifficulty === 'All' || (career.difficulty || '').toLowerCase() === selectedDifficulty.toLowerCase();
    return matchesSearch && matchesDiff;
  });

  const totalPages = Math.max(1, Math.ceil(filteredCareers.length / itemsPerPage));
  const paginatedCareers = filteredCareers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const difficultyFilters = ['All', 'Medium', 'High'];

  return (
    <div className="space-y-6 transition-colors pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center space-x-3">
            <Compass className="w-7 h-7 text-purple-600 dark:text-cyan-400" />
            <span>AI Career Recommendations</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Live role recommendations synthesized by Llama 3 &amp; Google Gemini calibrated to your profile and target direction ({targetRole}).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-500">
            <Target className="w-4 h-4 text-purple-500" />
            <span>{filteredCareers.length} Matched Roles</span>
          </div>
          <button
            onClick={() => fetchCareers(true)}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Synthesizing...' : 'Refresh AI Matches'}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex-1 w-full flex items-center space-x-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 px-3 py-2 rounded-xl">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search recommended roles, rationale, or required skills..."
            className="w-full bg-transparent text-xs font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-1.5">
          {difficultyFilters.map((diff) => (
            <button
              key={diff}
              onClick={() => {
                setSelectedDifficulty(diff);
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all shrink-0 ${
                selectedDifficulty === diff
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {diff === 'All' ? 'All Levels' : `${diff} Ramp`}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => fetchCareers(true)} className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold">
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="p-16 text-center space-y-3 glass-panel rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin mx-auto" />
          <div className="text-xs font-bold text-slate-600 dark:text-slate-400">
            Generating live career recommendations via AI...
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {paginatedCareers.length === 0 ? (
            <div className="col-span-3 text-center py-16 text-slate-500 dark:text-slate-400 space-y-2">
              <Compass className="w-8 h-8 mx-auto opacity-50" />
              <div className="font-bold">No career recommendations match your current filter.</div>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDifficulty('All');
                }}
                className="text-purple-600 dark:text-cyan-400 font-bold text-xs underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            paginatedCareers.map((career) => (
              <div
                key={career.id}
                className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm hover:border-purple-400 dark:hover:border-purple-500/50 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase text-purple-600 dark:text-cyan-400 tracking-wider">
                        Demand: {career.market_demand} · {career.learning_time}
                      </span>
                      <h3 className="text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                        {career.title}
                      </h3>
                      <div className="text-xs font-extrabold text-cyan-700 dark:text-cyan-400 flex items-center space-x-1 mt-0.5">
                        <DollarSign className="w-3.5 h-3.5" />
                        <span>{career.avg_salary}</span>
                        <span className="text-emerald-500 font-bold ml-1 flex items-center text-[10px]">
                          <TrendingUp className="w-3 h-3 mr-0.5" /> {career.difficulty}
                        </span>
                      </div>
                    </div>

                    <span className="bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-extrabold text-xs px-2.5 py-1 rounded-full border border-purple-300 dark:border-purple-500/40 shrink-0">
                      {Math.round(career.match_percentage)}% Match
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {career.why_this_career}
                  </p>

                  <div className="text-xs space-y-1.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-slate-900 dark:text-slate-300 font-bold text-[11px] flex items-center space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-purple-500" />
                      <span>Target Skill Gaps:</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(career.skill_gaps || []).map((sg, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/60"
                        >
                          {sg}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80">
                  <button
                    onClick={() => {
                      setTargetRole(career.title);
                      navigate('/roadmap');
                    }}
                    className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-purple-600 hover:text-white dark:hover:bg-cyan-500 dark:hover:text-slate-950 text-slate-800 dark:text-slate-200 font-extrabold text-xs py-2 px-3 rounded-xl transition-all flex items-center justify-center space-x-2 shadow-sm"
                  >
                    <span>Generate Roadmap for this Role</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {filteredCareers.length > itemsPerPage && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredCareers.length}
          itemsPerPage={itemsPerPage}
          onPageChange={(p) => setCurrentPage(p)}
        />
      )}
    </div>
  );
};
