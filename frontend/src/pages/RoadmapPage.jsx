import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Zap, AlertCircle } from 'lucide-react';
import { useCareerStore } from '../store/useCareerStore';
import { api } from '../lib/api';
import { RoadmapHeroStudio } from '../components/roadmap/RoadmapHeroStudio';
import { ConstellationPathCanvas } from '../components/roadmap/ConstellationPathCanvas';
import { RadialMindMapCanvas } from '../components/roadmap/RadialMindMapCanvas';
import { SyllabusPlannerView } from '../components/roadmap/SyllabusPlannerView';
import { ModuleInspectorDrawer } from '../components/roadmap/ModuleInspectorDrawer';

export const RoadmapPage = () => {
  const navigate = useNavigate();
  const { targetRole, setTargetRole } = useCareerStore();

  const [customTopic, setCustomTopic] = useState('');
  const [selectedNode, setSelectedNode] = useState(null);
  const [viewMode, setViewMode] = useState('constellation'); // 'constellation' | 'mindmap' | 'syllabus'

  const [isGenerating, setIsGenerating] = useState(true);
  const [mindMapData, setMindMapData] = useState(null);
  const [generationNotice, setGenerationNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [weeklyHours, setWeeklyHours] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('nav_roadmap_weekly_hours'));
      return saved > 0 ? saved : 10;
    } catch {
      return 10;
    }
  });

  const [completedNodeIds, setCompletedNodeIds] = useState(() => {
    try {
      const saved = localStorage.getItem('nav_completed_mindmap_nodes');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [studyNotes, setStudyNotes] = useState(() => {
    try {
      const saved = localStorage.getItem('nav_roadmap_study_notes');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handleSetWeeklyHours = (hrs) => {
    setWeeklyHours(hrs);
    try {
      localStorage.setItem('nav_roadmap_weekly_hours', String(hrs));
    } catch {}
  };

  const handleSaveNote = (nodeId, text) => {
    setStudyNotes((prev) => {
      const updated = { ...prev, [nodeId]: text };
      try {
        localStorage.setItem('nav_roadmap_study_notes', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const toggleNodeCompletion = (nodeId, e) => {
    if (e) e.stopPropagation();
    setCompletedNodeIds((prev) => {
      const updated = { ...prev, [nodeId]: !prev[nodeId] };
      try {
        localStorage.setItem('nav_completed_mindmap_nodes', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const loadMindMap = async (role) => {
    setIsGenerating(true);
    setErrorMsg('');
    try {
      const res = await api.getMindMap(role || 'Machine Learning Engineer');
      if (res && res.branches && res.branches.length > 0) {
        setMindMapData(res);
      } else {
        throw new Error('AI returned an empty roadmap structure.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load AI learning roadmap.');
      setMindMapData(null);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateFresh = async (overrideRole) => {
    const roleToUse = (overrideRole || customTopic || targetRole || 'Machine Learning Engineer').trim();
    if (!roleToUse) return;

    setIsGenerating(true);
    setErrorMsg('');
    setGenerationNotice(`Architecting 6-stage skill graph for "${roleToUse}"...`);

    try {
      const res = await api.generateMindMap(roleToUse);
      if (res && res.branches && res.branches.length > 0) {
        setMindMapData(res);
        setGenerationNotice(`Architecture ready via ${res.ai_provider || 'Live AI'}`);
      } else {
        throw new Error('AI returned an empty roadmap structure.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Live roadmap generation failed.');
      setGenerationNotice('');
    } finally {
      setIsGenerating(false);
      setTimeout(() => setGenerationNotice(''), 3500);
    }
  };

  const handleSelectRole = (nextRole) => {
    setTargetRole(nextRole);
    setCustomTopic('');
    handleGenerateFresh(nextRole);
  };

  useEffect(() => {
    loadMindMap(targetRole || 'Machine Learning Engineer');
  }, [targetRole]);

  const branches = mindMapData?.branches || [];

  const flatTopics = useMemo(() => {
    const list = [];
    branches.forEach((b) => {
      (b.subNodes || []).forEach((s) => {
        list.push({ branch: b, subNode: s });
      });
    });
    return list;
  }, [branches]);

  const totalSubNodes = flatTopics.length;
  const completedTopics = flatTopics.filter((item) => Boolean(completedNodeIds[item.subNode.id]));
  const completedSubNodesCount = completedTopics.length;
  const completionPercentage = totalSubNodes > 0 ? Math.round((completedSubNodesCount / totalSubNodes) * 100) : 0;

  const totalEstimatedHours =
    mindMapData?.total_estimated_hours ||
    flatTopics.reduce((acc, t) => acc + (t.subNode.estimatedHours || 0), 0);
  const completedHours = completedTopics.reduce((acc, t) => acc + (t.subNode.estimatedHours || 0), 0);
  const nextRecommended = flatTopics.find((item) => !completedNodeIds[item.subNode.id]) || flatTopics[0] || null;

  return (
    <div className="space-y-6 pb-16 transition-colors">
      {/* Unified Hero Studio Header + Prompt Bar + Telemetry HUD */}
      <RoadmapHeroStudio
        mindMapData={mindMapData}
        targetRole={targetRole}
        customTopic={customTopic}
        setCustomTopic={setCustomTopic}
        onSelectRole={handleSelectRole}
        onGenerate={() => handleGenerateFresh()}
        isGenerating={isGenerating}
        viewMode={viewMode}
        setViewMode={setViewMode}
        branches={branches}
        completedNodeIds={completedNodeIds}
        totalSubNodes={totalSubNodes}
        completedSubNodesCount={completedSubNodesCount}
        completionPercentage={completionPercentage}
        totalEstimatedHours={totalEstimatedHours}
        completedHours={completedHours}
        weeklyHours={weeklyHours}
        setWeeklyHours={handleSetWeeklyHours}
        nextRecommended={nextRecommended}
        onOpenRecommended={setSelectedNode}
      />

      {generationNotice && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 py-3 rounded-2xl border border-violet-500/30 dark:border-cyan-400/30 bg-violet-500/10 dark:bg-cyan-500/10 text-xs font-extrabold text-violet-700 dark:text-cyan-300 flex items-center gap-2.5"
        >
          <Zap className="w-4 h-4 text-violet-500 dark:text-cyan-400 animate-pulse shrink-0" />
          <span>{generationNotice}</span>
        </motion.div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            onClick={() => handleGenerateFresh()}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold shrink-0"
          >
            Retry AI Architect
          </button>
        </div>
      )}

      {/* Architectural Wireframe Loading Skeleton */}
      {isGenerating && !mindMapData ? (
        <div className="rounded-3xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/90 dark:bg-[#080C15] roadmap-blueprint p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-500 animate-ping" />
                <span>Architecting 6 Progressive Stages &amp; 18 Skill Modules...</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mapping dependencies, tutorial streams, reference documentation, and GitHub practice labs.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <div
                key={slot}
                className="rounded-2xl border border-slate-200 dark:border-white/[0.07] bg-white/80 dark:bg-[#111829]/80 p-5 space-y-3 animate-pulse"
              >
                <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="space-y-2 pt-2">
                  <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-900" />
                  <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-900" />
                  <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-900" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : mindMapData ? (
        viewMode === 'constellation' ? (
          <ConstellationPathCanvas
            mindMapData={mindMapData}
            branches={branches}
            completedNodeIds={completedNodeIds}
            studyNotes={studyNotes}
            nextRecommended={nextRecommended}
            onSelectNode={setSelectedNode}
            onToggleComplete={toggleNodeCompletion}
          />
        ) : viewMode === 'mindmap' ? (
          <RadialMindMapCanvas
            mindMapData={mindMapData}
            branches={branches}
            completedNodeIds={completedNodeIds}
            completionPercentage={completionPercentage}
            nextRecommended={nextRecommended}
            onSelectNode={setSelectedNode}
            onToggleComplete={toggleNodeCompletion}
          />
        ) : (
          <SyllabusPlannerView
            branches={branches}
            completedNodeIds={completedNodeIds}
            studyNotes={studyNotes}
            weeklyHours={weeklyHours}
            nextRecommended={nextRecommended}
            onSelectNode={setSelectedNode}
            onToggleComplete={toggleNodeCompletion}
          />
        )
      ) : null}

      {/* Slide-Over Studio Study Inspector Drawer */}
      <ModuleInspectorDrawer
        selectedNode={selectedNode}
        flatTopics={flatTopics}
        completedNodeIds={completedNodeIds}
        studyNotes={studyNotes}
        onSaveNote={handleSaveNote}
        onToggleComplete={toggleNodeCompletion}
        onSelectNode={setSelectedNode}
        onClose={() => setSelectedNode(null)}
        onPracticeInterview={(skillTitle) => {
          setTargetRole(skillTitle);
          setSelectedNode(null);
          navigate('/interview');
        }}
      />
    </div>
  );
};
