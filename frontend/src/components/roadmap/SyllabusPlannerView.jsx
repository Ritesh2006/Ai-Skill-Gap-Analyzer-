import React, { useState, useMemo } from 'react';
import {
  Clock,
  Check,
  Play,
  Globe,
  Terminal,
  ExternalLink,
  ChevronRight,
  Calendar,
  StickyNote,
  Sparkles,
} from 'lucide-react';
import { getBranchTheme, getIconComponent } from './roadmapUtils';

export const SyllabusPlannerView = ({
  branches,
  completedNodeIds,
  studyNotes,
  weeklyHours,
  nextRecommended,
  onSelectNode,
  onToggleComplete,
}) => {
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'pending' | 'mastered'

  // Compute cumulative week schedules per stage dynamically from weeklyHours
  const scheduledBranches = useMemo(() => {
    let runningHours = 0;
    const safePace = Math.max(1, weeklyHours || 10);
    return branches.map((branch, idx) => {
      const stageHours = (branch.subNodes || []).reduce((acc, s) => acc + (s.estimatedHours || 0), 0);
      const startWeek = Math.floor(runningHours / safePace) + 1;
      runningHours += stageHours;
      const endWeek = Math.max(startWeek, Math.ceil(runningHours / safePace));
      return {
        branch,
        idx,
        stageHours,
        weekLabel: startWeek === endWeek ? `Week ${startWeek}` : `Weeks ${startWeek}–${endWeek}`,
      };
    });
  }, [branches, weeklyHours]);

  return (
    <div className="space-y-5">
      {/* Syllabus Header Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          {[
            { id: 'all', label: 'Full Curriculum' },
            { id: 'pending', label: 'Remaining Modules' },
            { id: 'mastered', label: 'Mastered' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterMode(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all ${
                filterMode === tab.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/[0.08] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-violet-500 dark:text-cyan-400" />
          <span>Timeline paced at {weeklyHours} hours / week</span>
        </div>
      </div>

      {/* Stage Timeline Cards */}
      <div className="space-y-5">
        {scheduledBranches.map(({ branch, idx, stageHours, weekLabel }) => {
          const theme = getBranchTheme(idx);
          const BranchIcon = getIconComponent(branch.iconName);
          const subs = branch.subNodes || [];
          const doneCount = subs.filter((s) => Boolean(completedNodeIds[s.id])).length;
          const pct = subs.length > 0 ? Math.round((doneCount / subs.length) * 100) : 0;
          const allStageDone = subs.length > 0 && doneCount === subs.length;

          const visibleSubs = subs.filter((s) => {
            const done = Boolean(completedNodeIds[s.id]);
            if (filterMode === 'pending') return !done;
            if (filterMode === 'mastered') return done;
            return true;
          });

          if (visibleSubs.length === 0) return null;

          return (
            <div
              key={branch.id}
              className="rounded-3xl border border-slate-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-[#0D1322]/90 shadow-lg overflow-hidden"
            >
              <div className={`h-1 bg-gradient-to-r ${allStageDone ? 'from-emerald-400 to-teal-500' : theme.topBar}`} />

              <div className="p-5 sm:p-6 space-y-5">
                {/* Stage Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-white/[0.07]">
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/[0.08] flex items-center justify-center shrink-0">
                      <BranchIcon className={`w-5 h-5 ${allStageDone ? 'text-emerald-500' : theme.accentText}`} />
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold border ${allStageDone ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400' : theme.badgeBg}`}>
                          STAGE {branch.stepNumber}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {weekLabel} · {stageHours}h total
                        </span>
                        {allStageDone && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
                            <Sparkles className="w-3 h-3" /> Stage Mastered
                          </span>
                        )}
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                        {branch.title}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-32 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: allStageDone ? '#10B981' : theme.accentHex,
                        }}
                      />
                    </div>
                    <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 w-10 text-right">
                      {pct}%
                    </span>
                  </div>
                </div>

                {/* 3 Structured Module Study Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {visibleSubs.map((sub) => {
                    const isDone = Boolean(completedNodeIds[sub.id]);
                    const isNextUp = !isDone && nextRecommended?.subNode?.id === sub.id;
                    const hasNote = Boolean(studyNotes?.[sub.id]?.trim());

                    return (
                      <div
                        key={sub.id}
                        className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-all ${
                          isDone
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-400/50'
                            : isNextUp
                            ? 'bg-violet-50/70 dark:bg-cyan-950/20 border-violet-500/50 dark:border-cyan-400/50 shadow-sm'
                            : 'bg-slate-50/85 dark:bg-slate-950/70 border-slate-200 dark:border-white/[0.07]'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="px-2 py-0.5 rounded-md text-[10px] font-black text-white"
                                style={{ backgroundColor: isDone ? '#10B981' : theme.accentHex }}
                              >
                                Module {sub.number}
                              </span>
                              {isNextUp && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-violet-600 dark:bg-cyan-400 text-white dark:text-slate-950">
                                  Up Next
                                </span>
                              )}
                            </div>

                            <button
                              onClick={(e) => onToggleComplete(sub.id, e)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border flex items-center gap-1 transition-colors ${
                                isDone
                                  ? 'bg-emerald-500 border-emerald-500 text-white'
                                  : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-violet-500'
                              }`}
                            >
                              {isDone ? <Check className="w-3 h-3" /> : null}
                              <span>{isDone ? 'Mastered' : 'Mark Done'}</span>
                            </button>
                          </div>

                          <div
                            onClick={() => onSelectNode({ branch, subNode: sub })}
                            className="cursor-pointer space-y-1.5 group"
                          >
                            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-cyan-400 transition-colors leading-snug">
                              {sub.title}
                            </h4>
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                              {sub.description}
                            </p>
                          </div>

                          {/* Direct Inline Resource Launch Chips */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(sub.resources || []).map((res, rIdx) => {
                              const Icon = res.type === 'Video' ? Play : res.type === 'Lab' ? Terminal : Globe;
                              const chipClass =
                                res.type === 'Video'
                                  ? 'text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/20 hover:bg-rose-500/20'
                                  : res.type === 'Lab'
                                  ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20'
                                  : 'text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-cyan-500/20 hover:bg-cyan-500/20';

                              return (
                                <a
                                  key={rIdx}
                                  href={res.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold transition-colors ${chipClass}`}
                                >
                                  <Icon className="w-3 h-3" />
                                  <span>{res.type}</span>
                                  <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                                </a>
                              );
                            })}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between text-[11px] font-bold">
                          <div className="flex items-center gap-2.5 text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {sub.estimatedHours}h
                            </span>
                            {hasNote && (
                              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                <StickyNote className="w-3 h-3" /> Saved note
                              </span>
                            )}
                          </div>

                          <button
                            onClick={() => onSelectNode({ branch, subNode: sub })}
                            className="text-violet-600 dark:text-cyan-400 hover:underline flex items-center gap-0.5"
                          >
                            <span>Study Workspace</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
