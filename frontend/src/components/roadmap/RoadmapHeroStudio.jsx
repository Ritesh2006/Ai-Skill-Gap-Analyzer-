import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Target,
  Search,
  RefreshCw,
  Download,
  Copy,
  Check,
  ArrowRight,
  Clock,
  CheckCircle2,
  Network,
  Compass,
  ListChecks,
  Calendar,
} from 'lucide-react';
import {
  QUICK_TOPICS,
  ROLE_OPTIONS,
  WEEKLY_PACE_OPTIONS,
  getStudentRank,
  computeStudyETA,
  buildMarkdownSyllabus,
} from './roadmapUtils';

export const RoadmapHeroStudio = ({
  mindMapData,
  targetRole,
  customTopic,
  setCustomTopic,
  onSelectRole,
  onGenerate,
  isGenerating,
  viewMode,
  setViewMode,
  branches,
  completedNodeIds,
  totalSubNodes,
  completedSubNodesCount,
  completionPercentage,
  totalEstimatedHours,
  completedHours,
  weeklyHours,
  setWeeklyHours,
  nextRecommended,
  onOpenRecommended,
}) => {
  const [copiedMd, setCopiedMd] = useState(false);

  const studentRank = getStudentRank(completionPercentage);
  const remainingHours = Math.max(0, totalEstimatedHours - completedHours);
  const { weeksLeft, etaLabel } = computeStudyETA(remainingHours, weeklyHours);

  // Circle gauge (r=26 -> C = 163.36)
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = Math.max(0, circumference - (completionPercentage / 100) * circumference);

  const handleCopyMarkdown = () => {
    const md = buildMarkdownSyllabus(mindMapData, completedNodeIds);
    if (!md) return;
    navigator.clipboard?.writeText(md).then(() => {
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2200);
    }).catch(() => {});
  };

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownSyllabus(mindMapData, completedNodeIds);
    if (!md) return;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = (mindMapData?.target_role || 'learning-roadmap')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    link.download = `${safeName}-roadmap.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="relative rounded-3xl border border-slate-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-[#0D1322]/90 shadow-xl shadow-slate-200/50 dark:shadow-black/40 overflow-hidden">
      {/* Ambient Architectural Glow Mesh */}
      <div className="pointer-events-none absolute -top-28 -right-24 w-96 h-96 rounded-full bg-violet-500/15 dark:bg-violet-600/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-1/4 w-80 h-80 rounded-full bg-cyan-500/10 dark:bg-cyan-500/15 blur-3xl" />

      <div className="relative z-10 p-5 sm:p-7 space-y-5">
        {/* Top Row: Identity + Studio Switcher + Export */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-slate-900 dark:bg-white/10 text-white dark:text-cyan-300 border border-slate-800 dark:border-white/10">
                <Sparkles className="w-3 h-3 text-cyan-400" />
                <span>Curriculum Architect</span>
              </span>
              {mindMapData?.ai_provider && (
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Synthesized via <span className="text-slate-800 dark:text-slate-200 font-bold">{mindMapData.ai_provider}</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              {mindMapData?.target_role || targetRole || 'Machine Learning Engineer'}{' '}
              <span className="bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-500 bg-clip-text text-transparent">
                Mastery Studio
              </span>
            </h1>

            {mindMapData?.summary && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                {mindMapData.summary}
              </p>
            )}
          </div>

          {/* Controls: Segmented Mode Switcher + Export Actions */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center p-1 rounded-2xl bg-slate-100 dark:bg-slate-950/90 border border-slate-200 dark:border-white/[0.08]">
              {[
                { id: 'constellation', label: 'Flow Graph', icon: Network },
                { id: 'mindmap', label: 'Radial Map', icon: Compass },
                { id: 'syllabus', label: 'Focus Syllabus', icon: ListChecks },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setViewMode(tab.id)}
                    className={`relative px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                      active
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="roadmap-view-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-200/80 dark:border-white/10"
                      />
                    )}
                    <Icon className={`relative z-10 w-3.5 h-3.5 ${active ? 'text-violet-600 dark:text-cyan-400' : ''}`} />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {mindMapData && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleCopyMarkdown}
                  title="Copy Markdown Syllabus"
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                >
                  {copiedMd ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  onClick={handleDownloadMarkdown}
                  title="Download Roadmap (.md)"
                  className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Export</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Unified Sculptural Command Bar */}
        <div className="rounded-2xl border border-slate-200 dark:border-white/[0.09] bg-slate-50/85 dark:bg-slate-950/75 p-2 space-y-2.5">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
            {/* Track Selector */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-white/[0.08]">
              <Target className="w-4 h-4 text-violet-600 dark:text-cyan-400 shrink-0" />
              <select
                value={targetRole || 'Machine Learning Engineer'}
                onChange={(e) => onSelectRole(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-slate-900 dark:text-white focus:outline-none cursor-pointer pr-2"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} className="dark:bg-slate-900">
                    {opt}
                  </option>
                ))}
                {targetRole && !ROLE_OPTIONS.includes(targetRole) && (
                  <option value={targetRole} className="dark:bg-slate-900">
                    {targetRole}
                  </option>
                )}
              </select>
            </div>

            {/* Custom Natural Language Prompt Input */}
            <div className="flex-1 flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-white/[0.08] focus-within:border-violet-500 dark:focus-within:border-cyan-400 transition-colors">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onGenerate();
                }}
                placeholder="Architect a custom track for ANY skill or role (e.g., AI Agents, Rust Systems, Staff Frontend)..."
                className="w-full bg-transparent text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
              <span className="hidden lg:inline-flex px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-400 border border-slate-200 dark:border-slate-700">
                Enter
              </span>
            </div>

            <button
              onClick={() => onGenerate()}
              disabled={isGenerating}
              className="px-5 py-2.5 rounded-xl bg-slate-950 dark:bg-gradient-to-r dark:from-violet-600 dark:to-cyan-500 hover:opacity-90 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? 'Architecting...' : 'Architect Path'}</span>
            </button>
          </div>

          {/* Curated Track Pills */}
          <div className="flex flex-wrap items-center gap-1.5 px-1 pb-0.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
              Explore:
            </span>
            {QUICK_TOPICS.map((item) => {
              const isSelected = (customTopic || targetRole)?.toLowerCase() === item.label.toLowerCase();
              return (
                <button
                  key={item.label}
                  onClick={() => {
                    setCustomTopic(item.label);
                    onSelectRole(item.label);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                    isSelected
                      ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:border-violet-400 dark:hover:border-cyan-400/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.tag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Integrated Telemetry, 6-Stage Mini Pipeline, Pace Estimator & Up-Next Spotlight */}
        {mindMapData && (
          <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.07] grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            {/* Mastery Ring + Metrics */}
            <div className="lg:col-span-4 flex items-center gap-3.5">
              <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    strokeWidth="5"
                    fill="transparent"
                    className="stroke-slate-200 dark:stroke-slate-800"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    stroke="url(#hero-mastery-grad)"
                    strokeWidth="5"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-700"
                  />
                  <defs>
                    <linearGradient id="hero-mastery-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#8B5CF6" />
                      <stop offset="100%" stopColor="#06B6D4" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="absolute text-xs font-black text-slate-900 dark:text-white">
                  {completionPercentage}%
                </span>
              </div>

              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${studentRank.badgeClass}`}>
                    {studentRank.label}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-bold">
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {completedSubNodesCount}/{totalSubNodes} modules
                  </span>
                  <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    {completedHours}h / {totalEstimatedHours}h
                  </span>
                </div>
              </div>
            </div>

            {/* 6-Stage Interactive Pipeline Bar + Study Pace Selector */}
            <div className="lg:col-span-5 flex flex-col gap-2">
              <div className="grid grid-cols-6 gap-1.5">
                {branches.map((branch) => {
                  const subs = branch.subNodes || [];
                  const done = subs.filter((s) => Boolean(completedNodeIds[s.id])).length;
                  const pct = subs.length > 0 ? (done / subs.length) * 100 : 0;
                  return (
                    <button
                      key={branch.id}
                      onClick={() => onOpenRecommended({ branch, subNode: subs.find((s) => !completedNodeIds[s.id]) || subs[0] })}
                      title={`Stage ${branch.stepNumber}: ${branch.title} (${done}/${subs.length})`}
                      className="group text-left space-y-1"
                    >
                      <div className="flex items-center justify-between text-[9px] font-mono font-bold text-slate-400 group-hover:text-slate-800 dark:group-hover:text-white transition-colors">
                        <span>{branch.stepNumber}</span>
                        <span>{done}/{subs.length}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct === 100 ? '#10B981' : '#8B5CF6',
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Study Pace ETA */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-semibold">
                  <Calendar className="w-3.5 h-3.5 text-violet-500 dark:text-cyan-400" />
                  <span>Pace:</span>
                  <div className="inline-flex items-center gap-1 ml-1">
                    {WEEKLY_PACE_OPTIONS.map((hrs) => (
                      <button
                        key={hrs}
                        onClick={() => setWeeklyHours(hrs)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold transition-colors ${
                          weeklyHours === hrs
                            ? 'bg-violet-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {hrs}h/wk
                      </button>
                    ))}
                  </div>
                </div>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {weeksLeft === 0 ? 'All modules done!' : `~${weeksLeft} wks · Est. ${etaLabel}`}
                </span>
              </div>
            </div>

            {/* Smart "Up Next" Student Launcher */}
            {nextRecommended && (
              <div className="lg:col-span-3 flex lg:justify-end">
                <button
                  onClick={() => onOpenRecommended(nextRecommended)}
                  className="w-full lg:w-auto group flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border border-violet-500/30 dark:border-cyan-400/30 bg-gradient-to-r from-violet-500/10 via-indigo-500/10 to-cyan-500/10 hover:from-violet-500/20 hover:to-cyan-500/20 text-left transition-all shadow-sm"
                >
                  <div className="min-w-0">
                    <div className="text-[9px] font-extrabold uppercase tracking-widest text-violet-700 dark:text-cyan-300 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-600 dark:bg-cyan-400 animate-ping" />
                      <span>{completedSubNodesCount === totalSubNodes ? 'Review Path' : `Up Next · Stage ${nextRecommended.branch.stepNumber}`}</span>
                    </div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate max-w-[200px]">
                      {nextRecommended.subNode.title}
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
