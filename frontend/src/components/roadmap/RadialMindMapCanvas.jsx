import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Compass,
  Check,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Move,
} from 'lucide-react';
import { getBranchTheme, getIconComponent } from './roadmapUtils';

const BOARD_WIDTH = 1240;
const BOARD_HEIGHT = 760;

export const RadialMindMapCanvas = ({
  mindMapData,
  branches,
  completedNodeIds,
  completionPercentage,
  nextRecommended,
  onSelectNode,
  onToggleComplete,
}) => {
  const viewportRef = useRef(null);
  const artboardRef = useRef(null);
  const hubRef = useRef(null);
  const branchRefs = useRef({});
  const subRefs = useRef({});

  const [fitScale, setFitScale] = useState(0.86);
  const [userZoom, setUserZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hoveredBranchId, setHoveredBranchId] = useState(null);
  const [hoveredSubId, setHoveredSubId] = useState(null);
  const [svgPaths, setSvgPaths] = useState([]);

  const leftBranches = useMemo(() => branches.filter((b) => b.side === 'left'), [branches]);
  const rightBranches = useMemo(() => branches.filter((b) => b.side === 'right'), [branches]);

  const effectiveScale = Number((fitScale * userZoom).toFixed(3));

  // Automatically fit the 1240px artboard cleanly into whatever container width exists (zero clipping!)
  useEffect(() => {
    const updateFitScale = () => {
      if (!viewportRef.current) return;
      const vw = viewportRef.current.clientWidth;
      if (vw > 0) {
        const computed = Math.min(1.02, Math.max(0.55, (vw - 32) / BOARD_WIDTH));
        setFitScale(computed);
      }
    };
    updateFitScale();
    const ro = new ResizeObserver(updateFitScale);
    if (viewportRef.current) ro.observe(viewportRef.current);
    return () => ro.disconnect();
  }, [isFullscreen]);

  const computeSvgPaths = useCallback(() => {
    const board = artboardRef.current;
    const hub = hubRef.current;
    if (!board || !hub || branches.length === 0 || effectiveScale <= 0) {
      setSvgPaths([]);
      return;
    }

    const bRect = board.getBoundingClientRect();
    const hRect = hub.getBoundingClientRect();
    const inv = 1 / effectiveScale;

    const hubLeftX = (hRect.left - bRect.left) * inv;
    const hubRightX = (hRect.right - bRect.left) * inv;
    const hubCenterY = (hRect.top - bRect.top + hRect.height * 0.5) * inv;

    const paths = [];

    branches.forEach((branch, bIdx) => {
      const bEl = branchRefs.current[branch.id];
      if (!bEl) return;
      const elRect = bEl.getBoundingClientRect();
      const bCenterY = (elRect.top - bRect.top + elRect.height * 0.5) * inv;
      const isLeft = branch.side === 'left';
      const theme = getBranchTheme(bIdx);

      const startX = isLeft ? hubLeftX : hubRightX;
      const startY = hubCenterY;
      const endX = (isLeft ? elRect.right - bRect.left : elRect.left - bRect.left) * inv;
      const endY = bCenterY;
      const dx = (endX - startX) * 0.55;

      const stageSubs = branch.subNodes || [];
      const allDone = stageSubs.length > 0 && stageSubs.every((s) => Boolean(completedNodeIds[s.id]));

      paths.push({
        id: `hub-${branch.id}`,
        branchId: branch.id,
        subId: null,
        d: `M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX} ${endY}`,
        color: allDone ? '#10B981' : theme.accentHex,
        isMajor: true,
        isDone: allDone,
      });

      stageSubs.forEach((sub) => {
        const sEl = subRefs.current[sub.id];
        if (!sEl) return;
        const sRect = sEl.getBoundingClientRect();
        const sCenterY = (sRect.top - bRect.top + sRect.height * 0.5) * inv;

        const bPortX = (isLeft ? elRect.left - bRect.left : elRect.right - bRect.left) * inv;
        const sPortX = (isLeft ? sRect.right - bRect.left : sRect.left - bRect.left) * inv;
        const subDx = (sPortX - bPortX) * 0.52;
        const subDone = Boolean(completedNodeIds[sub.id]);

        paths.push({
          id: `sub-${branch.id}-${sub.id}`,
          branchId: branch.id,
          subId: sub.id,
          d: `M ${bPortX} ${bCenterY} C ${bPortX + subDx} ${bCenterY}, ${sPortX - subDx} ${sCenterY}, ${sPortX} ${sCenterY}`,
          color: subDone ? '#10B981' : theme.accentHex,
          isMajor: false,
          isDone: subDone,
        });
      });
    });

    setSvgPaths(paths);
  }, [branches, completedNodeIds, effectiveScale]);

  useEffect(() => {
    const raf = requestAnimationFrame(computeSvgPaths);
    const t = setTimeout(computeSvgPaths, 120);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [computeSvgPaths, mindMapData, isFullscreen]);

  const handlePointerDown = (e) => {
    if (e.target.closest('button') || e.target.closest('[data-node-interactive="true"]')) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp = () => setIsDragging(false);

  const resetViewport = () => {
    setUserZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Hub circumference (r=76 -> 477.5)
  const hubCirc = 477.5;
  const hubOffset = Math.max(0, hubCirc - (completionPercentage / 100) * hubCirc);

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      style={{ height: isFullscreen ? '100vh' : `${Math.round(BOARD_HEIGHT * fitScale + 72)}px` }}
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-40 rounded-none'
          : 'relative rounded-3xl border border-slate-200/90 dark:border-white/[0.08]'
      } bg-slate-50/95 dark:bg-[#080C15] roadmap-blueprint overflow-hidden select-none shadow-2xl ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Ambient Radial Spotlight */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.12),transparent_58%)]" />

      {/* Top-Left Canvas Legend */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200 dark:border-white/10 text-[11px] font-semibold text-slate-600 dark:text-slate-300 shadow-sm">
        <Move className="w-3.5 h-3.5 text-violet-500 dark:text-cyan-400" />
        <span>Drag canvas to pan · Click any module to study</span>
      </div>

      {/* Top-Right Studio Zoom/Fullscreen HUD */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-1 p-1 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-white/10 shadow-md">
        <button
          onClick={() => setUserZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="px-2 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
          {Math.round(userZoom * 100)}%
        </span>
        <button
          onClick={() => setUserZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={resetViewport}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
          title="Fit & Center"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-0.5" />
        <button
          onClick={() => setIsFullscreen((prev) => !prev)}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Mind Map'}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Centered Scaled Artboard */}
      <div className="w-full h-full flex items-center justify-center">
        <div
          ref={artboardRef}
          style={{
            width: `${BOARD_WIDTH}px`,
            height: `${BOARD_HEIGHT}px`,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${effectiveScale})`,
            transformOrigin: 'center center',
          }}
          className="relative shrink-0 flex items-center justify-center p-6 transition-transform duration-75"
        >
          {/* Smooth Bezier Signal Cables */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
            <defs>
              <filter id="radial-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>
            {svgPaths.map((p) => {
              const isFocused = hoveredSubId
                ? p.subId === hoveredSubId || (p.isMajor && p.branchId === hoveredBranchId)
                : hoveredBranchId
                ? p.branchId === hoveredBranchId
                : false;
              const isDimmed = (hoveredBranchId || hoveredSubId) && !isFocused;

              return (
                <path
                  key={p.id}
                  d={p.d}
                  fill="none"
                  stroke={p.color}
                  strokeWidth={isFocused ? (p.isMajor ? 3.5 : 2.5) : p.isMajor ? 2.2 : 1.6}
                  strokeDasharray={p.isDone || p.isMajor ? 'none' : '5 5'}
                  strokeLinecap="round"
                  opacity={isDimmed ? 0.14 : p.isMajor ? 0.8 : 0.65}
                  filter={isFocused ? 'url(#radial-glow)' : undefined}
                  className="transition-all duration-300"
                />
              );
            })}
          </svg>

          {/* 5-Column Unclipped Mind Map Grid */}
          <div className="relative z-10 w-full grid grid-cols-[265px_220px_190px_220px_265px] items-center justify-center gap-x-6">
            {/* Column 1: Left Skill Leaf Nodes (No truncation!) */}
            <div className="space-y-8">
              {leftBranches.map((branch, idx) => {
                const theme = getBranchTheme(idx);
                return (
                  <div key={branch.id} className="space-y-2.5 flex flex-col items-end">
                    {(branch.subNodes || []).map((sub) => {
                      const isDone = Boolean(completedNodeIds[sub.id]);
                      const isNext = !isDone && nextRecommended?.subNode?.id === sub.id;
                      return (
                        <button
                          key={sub.id}
                          ref={(el) => {
                            subRefs.current[sub.id] = el;
                          }}
                          onMouseEnter={() => {
                            setHoveredBranchId(branch.id);
                            setHoveredSubId(sub.id);
                          }}
                          onMouseLeave={() => {
                            setHoveredBranchId(null);
                            setHoveredSubId(null);
                          }}
                          onClick={() => onSelectNode({ branch, subNode: sub })}
                          className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-left text-xs font-bold transition-all shadow-sm ${
                            isDone
                              ? 'bg-emerald-50/95 dark:bg-emerald-950/75 border-emerald-400/70 text-emerald-900 dark:text-emerald-200'
                              : isNext
                              ? 'bg-violet-50 dark:bg-cyan-950/50 border-violet-500 dark:border-cyan-400 text-slate-900 dark:text-white shadow-md'
                              : 'bg-white/95 dark:bg-[#111829]/95 border-slate-200 dark:border-white/[0.08] text-slate-800 dark:text-slate-200 hover:border-violet-400 dark:hover:border-cyan-400'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              onClick={(e) => onToggleComplete(sub.id, e)}
                              className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black shrink-0 ${
                                isDone
                                  ? 'bg-emerald-500 text-white'
                                  : `text-white`
                              }`}
                              style={!isDone ? { backgroundColor: theme.accentHex } : undefined}
                            >
                              {isDone ? <Check className="w-3 h-3" /> : sub.number}
                            </span>
                            <span className="leading-snug line-clamp-2">{sub.title}</span>
                          </div>
                          <span className="text-[10px] font-semibold text-slate-400 shrink-0">{sub.estimatedHours}h</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Column 2: Left Stage Capsules */}
            <div className="space-y-14">
              {leftBranches.map((branch, idx) => {
                const theme = getBranchTheme(idx);
                const BranchIcon = getIconComponent(branch.iconName);
                const subs = branch.subNodes || [];
                const doneCount = subs.filter((s) => Boolean(completedNodeIds[s.id])).length;
                return (
                  <motion.div
                    key={branch.id}
                    ref={(el) => {
                      branchRefs.current[branch.id] = el;
                    }}
                    data-node-interactive="true"
                    whileHover={{ scale: 1.03 }}
                    onMouseEnter={() => setHoveredBranchId(branch.id)}
                    onMouseLeave={() => setHoveredBranchId(null)}
                    onClick={() => subs[0] && onSelectNode({ branch, subNode: subs[0] })}
                    className="cursor-pointer rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#111829]/95 shadow-lg overflow-hidden"
                  >
                    <div className={`h-1 bg-gradient-to-r ${theme.topBar}`} />
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                          <BranchIcon className={`w-4 h-4 ${theme.accentText}`} />
                        </div>
                        <span className={`text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md border ${theme.badgeBg}`}>
                          {branch.stepNumber} · {doneCount}/{subs.length}
                        </span>
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">
                        {branch.title}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Column 3: Neural Core Orb */}
            <div className="flex flex-col items-center justify-center relative">
              <div className="absolute w-52 h-52 rounded-full border border-dashed border-violet-500/30 dark:border-cyan-400/30 animate-spin-slow pointer-events-none" />
              <div
                ref={hubRef}
                className="relative w-44 h-44 rounded-full bg-white/95 dark:bg-[#0D1322] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col items-center justify-center text-center p-5"
              >
                <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 176 176">
                  <circle cx="88" cy="88" r="76" strokeWidth="4" fill="none" className="stroke-slate-200 dark:stroke-slate-800" />
                  <circle
                    cx="88"
                    cy="88"
                    r="76"
                    stroke="url(#radial-hub-grad)"
                    strokeWidth="4"
                    strokeDasharray={hubCirc}
                    strokeDashoffset={hubOffset}
                    strokeLinecap="round"
                    fill="none"
                  />
                  <defs>
                    <linearGradient id="radial-hub-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#8B5CF6" />
                      <stop offset="100%" stopColor="#06B6D4" />
                    </linearGradient>
                  </defs>
                </svg>

                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-500 flex items-center justify-center shadow-md mb-1.5">
                  <Compass className="w-5 h-5 text-white" />
                </div>
                <span className="text-[9px] font-mono font-extrabold uppercase tracking-widest text-violet-600 dark:text-cyan-400">
                  Core Target
                </span>
                <div className="text-xs font-black text-slate-900 dark:text-white leading-tight mt-0.5 line-clamp-2">
                  {mindMapData?.target_role}
                </div>
                <span className="mt-1.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
                  {completionPercentage}% Mastered
                </span>
              </div>
            </div>

            {/* Column 4: Right Stage Capsules */}
            <div className="space-y-14">
              {rightBranches.map((branch, idx) => {
                const theme = getBranchTheme(idx + 3);
                const BranchIcon = getIconComponent(branch.iconName);
                const subs = branch.subNodes || [];
                const doneCount = subs.filter((s) => Boolean(completedNodeIds[s.id])).length;
                return (
                  <motion.div
                    key={branch.id}
                    ref={(el) => {
                      branchRefs.current[branch.id] = el;
                    }}
                    data-node-interactive="true"
                    whileHover={{ scale: 1.03 }}
                    onMouseEnter={() => setHoveredBranchId(branch.id)}
                    onMouseLeave={() => setHoveredBranchId(null)}
                    onClick={() => subs[0] && onSelectNode({ branch, subNode: subs[0] })}
                    className="cursor-pointer rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#111829]/95 shadow-lg overflow-hidden"
                  >
                    <div className={`h-1 bg-gradient-to-r ${theme.topBar}`} />
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md border ${theme.badgeBg}`}>
                          {branch.stepNumber} · {doneCount}/{subs.length}
                        </span>
                        <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                          <BranchIcon className={`w-4 h-4 ${theme.accentText}`} />
                        </div>
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug text-right">
                        {branch.title}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Column 5: Right Skill Leaf Nodes */}
            <div className="space-y-8">
              {rightBranches.map((branch, idx) => {
                const theme = getBranchTheme(idx + 3);
                return (
                  <div key={branch.id} className="space-y-2.5 flex flex-col items-start">
                    {(branch.subNodes || []).map((sub) => {
                      const isDone = Boolean(completedNodeIds[sub.id]);
                      const isNext = !isDone && nextRecommended?.subNode?.id === sub.id;
                      return (
                        <button
                          key={sub.id}
                          ref={(el) => {
                            subRefs.current[sub.id] = el;
                          }}
                          onMouseEnter={() => {
                            setHoveredBranchId(branch.id);
                            setHoveredSubId(sub.id);
                          }}
                          onMouseLeave={() => {
                            setHoveredBranchId(null);
                            setHoveredSubId(null);
                          }}
                          onClick={() => onSelectNode({ branch, subNode: sub })}
                          className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-left text-xs font-bold transition-all shadow-sm ${
                            isDone
                              ? 'bg-emerald-50/95 dark:bg-emerald-950/75 border-emerald-400/70 text-emerald-900 dark:text-emerald-200'
                              : isNext
                              ? 'bg-violet-50 dark:bg-cyan-950/50 border-violet-500 dark:border-cyan-400 text-slate-900 dark:text-white shadow-md'
                              : 'bg-white/95 dark:bg-[#111829]/95 border-slate-200 dark:border-white/[0.08] text-slate-800 dark:text-slate-200 hover:border-violet-400 dark:hover:border-cyan-400'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              onClick={(e) => onToggleComplete(sub.id, e)}
                              className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black shrink-0 ${
                                isDone ? 'bg-emerald-500 text-white' : 'text-white'
                              }`}
                              style={!isDone ? { backgroundColor: theme.accentHex } : undefined}
                            >
                              {isDone ? <Check className="w-3 h-3" /> : sub.number}
                            </span>
                            <span className="leading-snug line-clamp-2">{sub.title}</span>
                          </div>
                          <span className="text-[10px] font-semibold text-slate-400 shrink-0">{sub.estimatedHours}h</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
