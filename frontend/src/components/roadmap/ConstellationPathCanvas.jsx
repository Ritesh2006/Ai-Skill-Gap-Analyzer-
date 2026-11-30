import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Clock,
  ChevronRight,
  Search,
  Trophy,
  Sparkles,
  Maximize2,
  Minimize2,
  PlayCircle,
  StickyNote,
} from 'lucide-react';
import { getBranchTheme, getIconComponent } from './roadmapUtils';

export const ConstellationPathCanvas = ({
  mindMapData,
  branches,
  completedNodeIds,
  studyNotes,
  nextRecommended,
  onSelectNode,
  onToggleComplete,
}) => {
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'pending' | 'mastered'
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredBranchId, setHoveredBranchId] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [conduits, setConduits] = useState([]);

  const canvasRef = useRef(null);
  const stageRefs = useRef({});
  const capstoneRef = useRef(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Serpentine layout: Top row 01 -> 02 -> 03, Bottom row reversed visually 06 <- 05 <- 04
  const topRow = useMemo(() => branches.slice(0, 3), [branches]);
  const bottomRowSource = useMemo(() => branches.slice(3, 6), [branches]);
  const bottomRowVisual = useMemo(() => [...bottomRowSource].reverse(), [bottomRowSource]);

  const completedBranchesMap = useMemo(() => {
    const map = {};
    branches.forEach((b) => {
      const subs = b.subNodes || [];
      map[b.id] = subs.length > 0 && subs.every((s) => Boolean(completedNodeIds[s.id]));
    });
    return map;
  }, [branches, completedNodeIds]);

  const computeConduits = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || branches.length < 2) {
      setConduits([]);
      return;
    }
    const cRect = canvas.getBoundingClientRect();
    if (cRect.width === 0 || cRect.height === 0) return;

    const getBox = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: r.left - cRect.left,
        right: r.right - cRect.left,
        top: r.top - cRect.top,
        bottom: r.bottom - cRect.top,
        cx: r.left - cRect.left + r.width / 2,
        cy: r.top - cRect.top + r.height / 2,
      };
    };

    const nextConduits = [];
    const orderedIds = branches.map((b) => b.id);

    for (let i = 0; i < orderedIds.length - 1; i++) {
      const fromId = orderedIds[i];
      const toId = orderedIds[i + 1];
      const fromBox = getBox(stageRefs.current[fromId]);
      const toBox = getBox(stageRefs.current[toId]);
      if (!fromBox || !toBox) continue;

      let d = '';
      let x1, y1, x2, y2;

      if (i < 2) {
        // Row 1 Left -> Right
        x1 = fromBox.right;
        y1 = fromBox.cy;
        x2 = toBox.left;
        y2 = toBox.cy;
        const dx = (x2 - x1) * 0.5;
        d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
      } else if (i === 2) {
        // Right-side 180° sweeping U-turn from Stage 03 down to Stage 04
        x1 = fromBox.right;
        y1 = fromBox.cy;
        x2 = toBox.right;
        y2 = toBox.cy;
        const curveSpan = 52;
        d = `M ${x1} ${y1} C ${x1 + curveSpan} ${y1}, ${x2 + curveSpan} ${y2}, ${x2} ${y2}`;
      } else {
        // Row 2 Right -> Left (Stage 04 -> 05 -> 06)
        x1 = fromBox.left;
        y1 = fromBox.cy;
        x2 = toBox.right;
        y2 = toBox.cy;
        const dx = (x1 - x2) * 0.5;
        d = `M ${x1} ${y1} C ${x1 - dx} ${y1}, ${x2 + dx} ${y2}, ${x2} ${y2}`;
      }

      const fromDone = Boolean(completedBranchesMap[fromId]);
      const toDone = Boolean(completedBranchesMap[toId]);
      const isFrontier = fromDone && !toDone;

      nextConduits.push({
        id: `conduit-${fromId}-${toId}`,
        fromId,
        toId,
        d,
        x1,
        y1,
        x2,
        y2,
        isDone: fromDone && toDone,
        isActive: isFrontier || (i === 0 && !fromDone),
      });
    }

    // Final stage -> Capstone beacon conduit
    const lastBranch = branches[branches.length - 1];
    const lastBox = lastBranch ? getBox(stageRefs.current[lastBranch.id]) : null;
    const capBox = getBox(capstoneRef.current);
    if (lastBox && capBox) {
      const x1 = lastBox.cx;
      const y1 = lastBox.bottom;
      const x2 = capBox.cx;
      const y2 = capBox.top;
      const dy = (y2 - y1) * 0.55;
      nextConduits.push({
        id: 'conduit-capstone',
        fromId: lastBranch.id,
        toId: 'capstone',
        d: `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`,
        x1,
        y1,
        x2,
        y2,
        isDone: Boolean(completedBranchesMap[lastBranch.id]),
        isActive: false,
      });
    }

    setConduits(nextConduits);
  }, [branches, completedBranchesMap]);

  useEffect(() => {
    const raf = requestAnimationFrame(computeConduits);
    const t = setTimeout(computeConduits, 140);
    const ro = new ResizeObserver(() => requestAnimationFrame(computeConduits));
    if (canvasRef.current) ro.observe(canvasRef.current);
    window.addEventListener('resize', computeConduits);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      ro.disconnect();
      window.removeEventListener('resize', computeConduits);
    };
  }, [computeConduits, mindMapData, isFullscreen]);

  const matchesFilterAndSearch = (sub) => {
    const isDone = Boolean(completedNodeIds[sub.id]);
    if (filterStatus === 'pending' && isDone) return false;
    if (filterStatus === 'mastered' && !isDone) return false;
    if (!normalizedQuery) return true;
    return (
      sub.title.toLowerCase().includes(normalizedQuery) ||
      (sub.description || '').toLowerCase().includes(normalizedQuery)
    );
  };

  const renderStageCard = (branch, originalIdx) => {
    const theme = getBranchTheme(originalIdx);
    const BranchIcon = getIconComponent(branch.iconName);
    const subs = branch.subNodes || [];
    const doneCount = subs.filter((s) => Boolean(completedNodeIds[s.id])).length;
    const totalHours = subs.reduce((acc, s) => acc + (s.estimatedHours || 0), 0);
    const allStageDone = subs.length > 0 && doneCount === subs.length;
    const isNextBranch = nextRecommended?.branch?.id === branch.id;

    return (
      <motion.div
        key={branch.id}
        ref={(el) => {
          stageRefs.current[branch.id] = el;
        }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: originalIdx * 0.04 }}
        onMouseEnter={() => setHoveredBranchId(branch.id)}
        onMouseLeave={() => setHoveredBranchId(null)}
        className={`relative rounded-2xl border bg-white/95 dark:bg-[#111829]/95 backdrop-blur-md transition-all duration-300 overflow-hidden shadow-lg shadow-slate-200/40 dark:shadow-black/35 ${
          allStageDone
            ? 'border-emerald-500/45 ring-1 ring-emerald-500/20'
            : isNextBranch
            ? 'border-violet-500/45 dark:border-cyan-400/45 ring-1 ring-violet-500/20 dark:ring-cyan-400/20'
            : 'border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
        }`}
      >
        {/* Surgical Top Spectrum Accent Line */}
        <div
          className={`h-1 w-full bg-gradient-to-r ${
            allStageDone ? 'from-emerald-400 to-teal-500' : theme.topBar
          }`}
        />

        {/* Subtle Corner Radial Aura */}
        <div className={`pointer-events-none absolute top-0 left-0 right-0 h-24 bg-gradient-to-b ${theme.glowBg} opacity-75`} />

        <div className="relative z-10 p-4 sm:p-5 space-y-4">
          {/* Stage Header */}
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/[0.08] flex items-center justify-center shrink-0">
                <BranchIcon className={`w-4 h-4 ${allStageDone ? 'text-emerald-500' : theme.accentText}`} />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold border ${allStageDone ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400' : theme.badgeBg}`}>
                    STAGE {branch.stepNumber}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">{totalHours}h</span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                  {branch.title}
                </h3>
              </div>
            </div>

            {/* Stage Progress Pill */}
            <div className="shrink-0 text-right">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  allStageDone
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {allStageDone ? <Check className="w-3 h-3" /> : null}
                <span>
                  {doneCount}/{subs.length}
                </span>
              </span>
            </div>
          </div>

          {/* Skill Nodes connected via Internal Vertical Tree Stem */}
          <div className="relative pl-4 space-y-2.5 before:content-[''] before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-slate-700/80">
            {subs.map((sub) => {
              const isDone = Boolean(completedNodeIds[sub.id]);
              const isNextUp = !isDone && nextRecommended?.subNode?.id === sub.id;
              const matches = matchesFilterAndSearch(sub);
              const hasNote = Boolean(studyNotes?.[sub.id]?.trim());

              return (
                <div key={sub.id} className="relative flex items-center">
                  {/* Horizontal tick line from tree stem */}
                  <span
                    className={`absolute -left-2.5 w-2.5 h-px ${
                      isDone ? 'bg-emerald-500' : isNextUp ? 'bg-violet-500 dark:bg-cyan-400' : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  />

                  <div
                    onClick={() => onSelectNode({ branch, subNode: sub })}
                    className={`w-full group cursor-pointer rounded-xl border p-3 transition-all ${
                      !matches ? 'opacity-25 scale-[0.98]' : 'opacity-100'
                    } ${
                      isDone
                        ? 'bg-emerald-50/75 dark:bg-emerald-950/25 border-emerald-400/50 dark:border-emerald-500/35'
                        : isNextUp
                        ? 'bg-violet-50/85 dark:bg-cyan-950/25 border-violet-500/55 dark:border-cyan-400/55 shadow-sm'
                        : 'bg-slate-50/90 dark:bg-slate-900/75 border-slate-200/85 dark:border-white/[0.06] hover:border-violet-400 dark:hover:border-cyan-400/60 hover:bg-white dark:hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          onClick={(e) => onToggleComplete(sub.id, e)}
                          title={isDone ? 'Mark incomplete' : 'Mark mastered'}
                          className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black shrink-0 transition-all ${
                            isDone
                              ? 'bg-emerald-500 text-white shadow-sm'
                              : isNextUp
                              ? 'bg-violet-600 dark:bg-cyan-400 text-white dark:text-slate-950'
                              : 'bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:border-violet-500'
                          }`}
                        >
                          {isDone ? <Check className="w-3 h-3" /> : sub.number}
                        </button>

                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                              {sub.title}
                            </span>
                            {isNextUp && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-violet-600 dark:bg-cyan-400 text-white dark:text-slate-950">
                                Next Up
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {sub.estimatedHours}h
                            </span>
                            <span className="flex items-center gap-1">
                              <PlayCircle className="w-3 h-3 text-rose-500" />
                              {sub.resources?.length || 3} resources
                            </span>
                            {hasNote && (
                              <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                                <StickyNote className="w-3 h-3" />
                                Note
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-violet-600 dark:group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-40 bg-slate-50 dark:bg-[#080C15] p-4 sm:p-6 overflow-y-auto'
          : 'relative rounded-3xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/90 dark:bg-[#080C15]'
      } roadmap-blueprint shadow-xl transition-all`}
    >
      {/* Top Blueprint Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.07] bg-white/75 dark:bg-[#0D1322]/75 backdrop-blur-md rounded-t-3xl">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Modules' },
            { id: 'pending', label: 'Up Next / Pending' },
            { id: 'mastered', label: 'Mastered' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-all ${
                filterStatus === tab.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/[0.08]">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Spotlight skill..."
              className="bg-transparent text-xs font-medium text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none w-36 sm:w-44"
            />
          </div>

          <button
            onClick={() => setIsFullscreen((prev) => !prev)}
            title={isFullscreen ? 'Exit Fullscreen' : 'Expand Blueprint Studio'}
            className="p-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* DESKTOP SERPENTINE ARCHITECTURAL BLUEPRINT (lg+) */}
      <div ref={canvasRef} className="hidden lg:block relative px-8 py-9 pr-16 xl:pr-20">
        {/* SVG Circuit Conduits Layer */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
          <defs>
            <linearGradient id="conduit-active-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>

          {conduits.map((c) => {
            const isHighlighted = hoveredBranchId === c.fromId || hoveredBranchId === c.toId;
            return (
              <g key={c.id}>
                {/* Base Rail */}
                <path
                  d={c.d}
                  fill="none"
                  stroke={c.isDone ? '#10B981' : isHighlighted ? '#8B5CF6' : 'rgba(148, 163, 184, 0.35)'}
                  strokeWidth={isHighlighted ? 3.5 : 2.5}
                  strokeDasharray={c.isDone ? 'none' : '6 6'}
                  strokeLinecap="round"
                  className={!c.isDone ? 'animate-dash-flow transition-colors duration-300' : 'transition-colors duration-300'}
                />

                {/* Terminal Ports */}
                <circle
                  cx={c.x1}
                  cy={c.y1}
                  r="4"
                  fill={c.isDone ? '#10B981' : '#8B5CF6'}
                  className="opacity-85"
                />
                <circle
                  cx={c.x2}
                  cy={c.y2}
                  r="4"
                  fill={c.isDone ? '#10B981' : '#06B6D4'}
                  className="opacity-85"
                />

                {/* Animated Signal Particle on Active Frontier */}
                {c.isActive && (
                  <circle r="4" fill="#22D3EE">
                    <animateMotion dur="2.6s" repeatCount="indefinite" path={c.d} />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>

        <div className="relative z-10 space-y-10">
          {/* Origin Track Indicator */}
          <div className="flex items-center justify-between text-[11px] font-mono font-bold uppercase tracking-widest text-slate-400">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              START // STAGE 01 TO 03
            </span>
            <span className="hidden xl:inline text-slate-400">
              Follow the illuminated circuit · Click any skill node to open resources & notes
            </span>
          </div>

          {/* Row 1: Stages 01 -> 02 -> 03 */}
          <div className="grid grid-cols-3 gap-8 items-start">
            {topRow.map((branch, idx) => renderStageCard(branch, idx))}
          </div>

          {/* Row 2: Stages 06 <- 05 <- 04 (Right-to-Left Serpentine Return) */}
          {bottomRowVisual.length > 0 && (
            <div className="grid grid-cols-3 gap-8 items-start">
              {bottomRowVisual.map((branch) => {
                const origIdx = branches.findIndex((b) => b.id === branch.id);
                return renderStageCard(branch, origIdx);
              })}
            </div>
          )}

          {/* Capstone Destination Beacon */}
          <div className="flex justify-center pt-2">
            <div
              ref={capstoneRef}
              className="inline-flex items-center gap-4 px-6 py-4 rounded-2xl border border-amber-400/40 bg-white/95 dark:bg-[#111829]/95 shadow-lg shadow-amber-500/5"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-md shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] font-mono font-extrabold uppercase tracking-widest text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>Capstone Milestone</span>
                </div>
                <div className="text-sm font-black text-slate-900 dark:text-white">
                  {mindMapData?.target_role} Production Readiness
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE / TABLET CONNECTED SPINE (< lg) */}
      <div className="lg:hidden p-4 sm:p-6 space-y-5 relative">
        {branches.map((branch, idx) => (
          <div key={branch.id} className="relative">
            {renderStageCard(branch, idx)}
          </div>
        ))}
      </div>
    </div>
  );
};
