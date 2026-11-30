import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Clock,
  Award,
  Play,
  Terminal,
  Globe,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  BookOpen,
  StickyNote,
} from 'lucide-react';
import { getDomainLabel } from './roadmapUtils';

export const ModuleInspectorDrawer = ({
  selectedNode,
  flatTopics,
  completedNodeIds,
  studyNotes,
  onSaveNote,
  onToggleComplete,
  onSelectNode,
  onClose,
  onPracticeInterview,
}) => {
  const selectedIdx = selectedNode
    ? flatTopics.findIndex((t) => t.subNode.id === selectedNode.subNode.id)
    : -1;

  const navigateStep = (delta) => {
    if (selectedIdx === -1) return;
    const nextIdx = selectedIdx + delta;
    if (nextIdx >= 0 && nextIdx < flatTopics.length) {
      onSelectNode(flatTopics[nextIdx]);
    }
  };

  useEffect(() => {
    if (!selectedNode) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && document.activeElement?.tagName !== 'TEXTAREA') {
        navigateStep(-1);
      }
      if (e.key === 'ArrowRight' && document.activeElement?.tagName !== 'TEXTAREA') {
        navigateStep(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNode, selectedIdx, flatTopics]);

  const isDone = selectedNode ? Boolean(completedNodeIds[selectedNode.subNode.id]) : false;
  const noteText = selectedNode ? studyNotes?.[selectedNode.subNode.id] || '' : '';

  return (
    <AnimatePresence>
      {selectedNode && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
          />

          {/* Right Slide-Over Studio Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="relative z-10 w-full max-w-xl h-full bg-white dark:bg-[#0D1322] border-l border-slate-200 dark:border-white/[0.08] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-white/[0.08] flex items-start justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm shadow-md shrink-0 text-white ${
                    isDone ? 'bg-emerald-500' : 'bg-gradient-to-br from-violet-600 to-cyan-500'
                  }`}
                >
                  {selectedNode.subNode.number}
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="text-[10px] font-mono font-extrabold uppercase tracking-widest text-violet-600 dark:text-cyan-400">
                    Stage {selectedNode.branch.stepNumber} · {selectedNode.branch.title}
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-snug">
                    {selectedNode.subNode.title}
                  </h2>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Study Workspace Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
              {/* Focus Time + Mastery Status */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-white/[0.07]">
                <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                  <Clock className="w-4 h-4 text-violet-600 dark:text-cyan-400" />
                  <span>Study Budget: {selectedNode.subNode.estimatedHours} Hours</span>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                    isDone
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {isDone ? 'Mastered ✓' : 'In Progress'}
                </span>
              </div>

              {/* Learning Objective */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-white/[0.07] space-y-2">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <BookOpen className="w-3.5 h-3.5 text-violet-500 dark:text-cyan-400" />
                  <span>Core Scope & Objective</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {selectedNode.subNode.description}
                </p>
              </div>

              {/* Curated Resource Launchpad */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Study Launchpad
                  </span>
                  <span className="text-[10px] font-bold text-violet-600 dark:text-cyan-400">
                    Video · Documentation · Labs
                  </span>
                </div>

                <div className="space-y-2.5">
                  {selectedNode.subNode.resources?.map((res, idx) => {
                    const isVideo = res.type === 'Video';
                    const isLab = res.type === 'Lab';
                    const Icon = isVideo ? Play : isLab ? Terminal : Globe;
                    return (
                      <a
                        key={idx}
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-slate-900/75 hover:border-violet-400 dark:hover:border-cyan-400 transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm ${
                              isVideo ? 'bg-rose-500' : isLab ? 'bg-emerald-600' : 'bg-cyan-600'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                              {res.name}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                              {getDomainLabel(res.url)} · {res.type}
                            </div>
                          </div>
                        </div>
                        <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-violet-600 dark:group-hover:text-cyan-400 shrink-0" />
                      </a>
                    );
                  })}
                </div>
              </div>

              {/* Personal Study Scratchpad */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                    <span>Personal Study Notes (Autosaved)</span>
                  </label>
                  <span className="text-[10px] text-slate-400">Saved locally</span>
                </div>
                <textarea
                  rows={4}
                  value={noteText}
                  onChange={(e) => onSaveNote(selectedNode.subNode.id, e.target.value)}
                  placeholder="Write key commands, concepts, portfolio ideas, or links while studying this topic..."
                  className="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-slate-950/75 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-violet-500 dark:focus:border-cyan-400 resize-none"
                />
              </div>

              {/* Live Mock Interview Bridge Card */}
              <div className="p-4 rounded-2xl border border-violet-500/25 dark:border-cyan-400/25 bg-gradient-to-r from-violet-500/10 to-cyan-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-violet-600 dark:text-cyan-400" />
                    <span>Ready to test yourself?</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Launch an AI Mock Interview centered on {selectedNode.subNode.title}.
                  </p>
                </div>
                <button
                  onClick={() => onPracticeInterview(selectedNode.subNode.title)}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-extrabold hover:opacity-90 transition-opacity shrink-0"
                >
                  Practice Interview &rarr;
                </button>
              </div>
            </div>

            {/* Sticky Footer: Topic Stepper + Mastered Button */}
            <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50/90 dark:bg-slate-950/90 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigateStep(-1)}
                  disabled={selectedIdx <= 0}
                  className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-35 hover:bg-white dark:hover:bg-slate-800"
                  title="Previous Module (Left Arrow)"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigateStep(1)}
                  disabled={selectedIdx < 0 || selectedIdx >= flatTopics.length - 1}
                  className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-35 hover:bg-white dark:hover:bg-slate-800"
                  title="Next Module (Right Arrow)"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono font-bold text-slate-500">
                  {selectedIdx + 1} / {flatTopics.length}
                </span>
              </div>

              <button
                onClick={() => onToggleComplete(selectedNode.subNode.id)}
                className={`px-6 py-2.5 rounded-xl font-extrabold text-xs shadow-lg transition-all flex items-center gap-2 ${
                  isDone
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-gradient-to-r from-violet-600 to-cyan-500 hover:opacity-95 text-white'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isDone ? 'Mastered ✓' : 'Mark Module Mastered'}</span>
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
