import React, { useState, useRef, useEffect } from 'react';
import { Terminal, Send, UserCheck, User, Activity } from 'lucide-react';
import { api } from '../lib/api';
import { useCareerStore } from '../store/useCareerStore';
import { useAuthStore } from '../store/useAuthStore';

// Rich Markdown Text Parser for clean rendering of bolding, lists, headers & links
const FormattedMarkdownText = ({ text }) => {
  const parseInline = (str) => {
    const parts = str.split(/(\*\*.*?\*\*|\*.*?\*|\[.*?\]\(.*?\))/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-extrabold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*') && !part.startsWith('**')) {
        return <em key={i} className="italic text-purple-700 dark:text-cyan-300">{part.slice(1, -1)}</em>;
      }
      if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
        const match = part.match(/^\[(.*?)\]\((.*?)\)$/);
        if (match) {
          return (
            <a
              key={i}
              href={match[2]}
              target="_blank"
              rel="noreferrer"
              className="text-purple-600 dark:text-cyan-400 font-bold underline hover:text-purple-500 underline-offset-2"
            >
              {match[1]}
            </a>
          );
        }
      }
      return part;
    });
  };

  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 break-words">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        if (trimmed === '---' || trimmed === '***') {
          return <hr key={idx} className="my-2.5 border-slate-200 dark:border-slate-800/80" />;
        }
        if (trimmed.startsWith('### ')) {
          return <h4 key={idx} className="text-xs font-extrabold text-purple-600 dark:text-cyan-400 mt-2 mb-0.5">{parseInline(trimmed.replace('### ', ''))}</h4>;
        }
        if (trimmed.startsWith('## ')) {
          return <h3 key={idx} className="text-sm font-extrabold text-purple-600 dark:text-cyan-400 mt-2.5 mb-1">{parseInline(trimmed.replace('## ', ''))}</h3>;
        }
        if (trimmed.startsWith('• ') || trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
          const itemText = trimmed.replace(/^[•\*\-]\s+/, '');
          return (
            <div key={idx} className="flex items-start space-x-2 my-0.5 pl-1">
              <span className="text-purple-500 dark:text-cyan-400 font-extrabold text-xs">•</span>
              <span className="flex-1">{parseInline(itemText)}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const num = trimmed.match(/^\d+/)?.[0] || '1';
          const itemText = trimmed.replace(/^\d+\.\s+/, '');
          return (
            <div key={idx} className="flex items-start space-x-2 my-0.5 pl-0.5">
              <span className="font-extrabold text-purple-600 dark:text-cyan-400 text-xs">{num}.</span>
              <span className="flex-1">{parseInline(itemText)}</span>
            </div>
          );
        }
        return <p key={idx} className="my-0.5 leading-relaxed">{parseInline(line)}</p>;
      })}
    </div>
  );
};

export const AICommandCenterPage = () => {
  const { targetRole, careerDNA, skillGap, resumeAnalysis } = useCareerStore();
  const { user } = useAuthStore();
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);

  const readinessDisplay = skillGap?.current_readiness ?? careerDNA?.career_readiness;
  const topPriorityGap = skillGap?.missing_skills?.[0] || careerDNA?.weaknesses?.[0] || `Review live ${targetRole} Skill Gap Matrix`;

  const [messages, setMessages] = useState([
    {
      sender: 'assistant',
      text: `Hello ${user?.full_name || 'Alex'}! I am your **Career Intelligence Orchestrator Agent**. How can I help guide your career path today?`,
      agents: ['Orchestrator']
    }
  ]);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    const userText = prompt;
    setPrompt('');
    setMessages(prev => [...prev, { sender: 'user', text: userText }]);
    setIsLoading(true);

    try {
      const res = await api.sendAICommand(userText, {
        target_role: targetRole,
        readiness_score: readinessDisplay ?? null,
        user_email: user?.email,
      });
      setMessages(prev => [
        ...prev,
        {
          sender: 'assistant',
          text: res.response,
          agents: res.agents_executed,
          traces: res.agent_traces
        }
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          sender: 'assistant',
          text: `Error executing AI agent pipeline: ${err.message || 'Server error'}`
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full min-h-0 flex-1 transition-colors overflow-hidden">
      {/* Left Sidebar: Shortcuts */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hidden lg:flex flex-col space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm overflow-y-auto min-h-0">
        <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center space-x-2 shrink-0">
          <Terminal className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
          <span>Shortcuts</span>
        </div>
        <div className="space-y-2 flex-1">
          <button
            onClick={() => setPrompt("Find me entry-level machine learning jobs and tell me what skills I'm missing.")}
            className="w-full text-left glass-card p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 hover:text-purple-600 dark:hover:text-white hover:border-purple-400 transition-all bg-white dark:bg-slate-900/50"
          >
            "Find entry-level ML jobs & missing skills"
          </button>
          <button
            onClick={() => setPrompt("How can I improve my resume ATS score for a Data Scientist role?")}
            className="w-full text-left glass-card p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 hover:text-purple-600 dark:hover:text-white hover:border-purple-400 transition-all bg-white dark:bg-slate-900/50"
          >
            "Improve ATS score for Data Scientist"
          </button>
          <button
            onClick={() => setPrompt("Generate a 4-week study plan for PyTorch & Docker.")}
            className="w-full text-left glass-card p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 hover:text-purple-600 dark:hover:text-white hover:border-purple-400 transition-all bg-white dark:bg-slate-900/50"
          >
            "4-week study plan for PyTorch & Docker"
          </button>
        </div>
      </div>

      {/* Center Chat Area */}
      <div className="lg:col-span-2 glass-panel p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between h-full min-h-0 bg-white/80 dark:bg-slate-900/80 shadow-sm overflow-hidden">
        {/* Header Indicator */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-2 shrink-0">
          <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>Multi-Service Command Center</span>
          </div>
          <div className="flex items-center space-x-1.5 bg-purple-100 dark:bg-purple-950/80 px-2.5 py-1 rounded-full border border-purple-300 dark:border-purple-500/40 text-[10px] font-extrabold text-purple-700 dark:text-purple-300 shadow-sm">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Orchestrator Engine Active</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pr-2">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex items-start space-x-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-900/60 border border-purple-300 dark:border-purple-500/40 flex items-center justify-center text-purple-700 dark:text-purple-300 shrink-0 shadow-sm">
                  <UserCheck className="w-4 h-4" />
                </div>
              )}

              <div className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-purple-600 text-white shadow-lg font-medium'
                  : 'glass-card border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 bg-white dark:bg-slate-900/80 shadow-sm'
              }`}>
                {msg.agents && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {msg.agents.map((ag, idx) => (
                      <span key={idx} className="bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[10px] font-bold px-2 py-0.5 rounded border border-purple-300 dark:border-purple-500/30">
                        {ag}
                      </span>
                    ))}
                  </div>
                )}
                <FormattedMarkdownText text={msg.text} />
              </div>

              {msg.sender === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-white shrink-0 shadow-sm">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center space-x-3 text-xs text-purple-700 dark:text-purple-400 font-semibold">
              <Activity className="w-4 h-4 animate-spin" />
              <span>Orchestrating Services (Profile → Skill Gap → Job Engine)...</span>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSend} className="mt-4 flex items-center space-x-2 shrink-0">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask AI Career Mentor anything..."
            className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 shadow-sm"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="bg-purple-600 hover:bg-purple-500 text-white p-3 rounded-xl shadow-lg transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Right Sidebar: Context Panel */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hidden lg:flex flex-col space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm overflow-y-auto min-h-0">
        <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider shrink-0">User Intelligence Context</div>
        
        <div className="space-y-3 text-xs flex-1">
          <div className="glass-card p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 bg-white dark:bg-slate-900/50">
            <div className="text-slate-500 dark:text-slate-400 font-bold">Target Direction</div>
            <div className="text-slate-900 dark:text-white font-extrabold">{targetRole}</div>
          </div>

          <div className="glass-card p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 bg-white dark:bg-slate-900/50">
            <div className="text-slate-500 dark:text-slate-400 font-bold">Career Readiness</div>
            <div className="text-cyan-700 dark:text-cyan-400 font-extrabold text-lg">
              {readinessDisplay !== undefined && readinessDisplay !== null ? `${Math.round(readinessDisplay)}%` : 'Run Skill Audit'}
            </div>
          </div>

          <div className="glass-card p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 bg-white dark:bg-slate-900/50">
            <div className="text-slate-500 dark:text-slate-400 font-bold">Resume ATS Score</div>
            <div className="text-purple-700 dark:text-purple-400 font-extrabold text-lg">
              {resumeAnalysis?.ats_score !== undefined ? `${Math.round(resumeAnalysis.ats_score)} / 100` : 'No Resume Audited'}
            </div>
          </div>

          <div className="glass-card p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 bg-white dark:bg-slate-900/50">
            <div className="text-slate-500 dark:text-slate-400 font-bold">Priority Growth Area</div>
            <div className="text-slate-800 dark:text-slate-200 font-medium">{topPriorityGap}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
