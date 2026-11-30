import React, { useState, useEffect } from 'react';
import { Target, RefreshCw, AlertCircle } from 'lucide-react';
import { useCareerStore } from '../store/useCareerStore';
import { api } from '../lib/api';

export const SkillsPage = () => {
  const { targetRole, setTargetRole, setSkillGap, skillGap } = useCareerStore();
  const [roleDraft, setRoleDraft] = useState(targetRole || 'Machine Learning Engineer');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const analyzeRoleGaps = async (roleToAnalyze, refresh = false) => {
    const cleanRole = (roleToAnalyze || '').trim();
    if (!cleanRole) return;
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await api.getSkillGap(cleanRole, refresh);
      if (data) setSkillGap(data);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to compute live AI skill gap analysis.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    analyzeRoleGaps(targetRole || 'Machine Learning Engineer', false);
  }, [targetRole]);

  const requirements = skillGap?.detailed_requirements || [];
  const strongCount = (skillGap?.strong_skills || []).length;
  const weakCount = (skillGap?.weak_skills || []).length;
  const missingCount = (skillGap?.missing_skills || []).length;
  const readinessScore = Math.round(skillGap?.current_readiness || 0);
  const gapScore = Math.round(skillGap?.gap_score || Math.max(0, 100 - readinessScore));

  const getCategory = (req) => {
    if (req.gap === 0 || req.current_level >= 4) return 'Strong';
    if (req.current_level >= 2) return 'Weak';
    return 'Missing';
  };

  return (
    <div className="space-y-8 transition-colors">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center space-x-3">
            <Target className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            <span>Live AI Skill Gap Matrix</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Dynamically benchmarks your verified profile &amp; resume skills against live requirements for {targetRole || roleDraft}.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setTargetRole(roleDraft);
            analyzeRoleGaps(roleDraft, true);
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            value={roleDraft}
            onChange={(e) => setRoleDraft(e.target.value)}
            placeholder="e.g. Full Stack Developer"
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 font-bold w-48 sm:w-56"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Analyze</span>
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => analyzeRoleGaps(roleDraft, true)} className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold">
            Retry
          </button>
        </div>
      )}

      {isLoading && !skillGap ? (
        <div className="p-14 text-center space-y-3 glass-panel rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin mx-auto" />
          <div className="text-xs font-bold text-slate-600 dark:text-slate-400">
            Computing skill readiness and gap matrix via AI...
          </div>
        </div>
      ) : (
        <>
          <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6 bg-white/80 dark:bg-slate-900/80 shadow-sm">
            <div className="space-y-1 text-center md:text-left">
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Skill Gap Readiness Score</div>
              <div className="text-3xl font-extrabold text-cyan-600 dark:text-cyan-400">
                {readinessScore}% <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">(Gap: {gapScore}%)</span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                Live benchmark calibrated for {skillGap?.target_role || targetRole}.
              </div>
            </div>

            <div className="flex space-x-4">
              <div className="glass-card px-4 py-2.5 rounded-xl text-center border border-emerald-300 dark:border-emerald-500/30 bg-white dark:bg-slate-900">
                <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{strongCount}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase">Strong Skills</div>
              </div>
              <div className="glass-card px-4 py-2.5 rounded-xl text-center border border-amber-300 dark:border-amber-500/30 bg-white dark:bg-slate-900">
                <div className="text-lg font-bold text-amber-600 dark:text-amber-400">{weakCount}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase">Weak Skills</div>
              </div>
              <div className="glass-card px-4 py-2.5 rounded-xl text-center border border-rose-300 dark:border-rose-500/30 bg-white dark:bg-slate-900">
                <div className="text-lg font-bold text-rose-600 dark:text-rose-400">{missingCount}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase">Missing Skills</div>
              </div>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Granular Skill Breakdown</h3>
            {requirements.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center">
                Enter your target role above and click Analyze to generate live requirements.
              </div>
            ) : (
              <div className="space-y-3">
                {requirements.map((item, idx) => {
                  const category = getCategory(item);
                  return (
                    <div key={idx} className="glass-card p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900/50">
                      <div>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white">{item.skill}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Current Level: {item.current_level} / 5 • Required: {item.required_level} / 5 (Gap: {item.gap})
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full border ${
                          category === 'Strong'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                            : category === 'Weak'
                            ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-500/40 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {category}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
