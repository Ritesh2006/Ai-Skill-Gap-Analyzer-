import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Target,
  Briefcase,
  ArrowUpRight,
  CheckCircle2,
  TrendingUp,
  Zap,
  Compass,
  GraduationCap,
  Building2,
  Award,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useCareerStore } from '../store/useCareerStore';
import { api } from '../lib/api';

export const DashboardPage = () => {
  const { user } = useAuthStore();
  const {
    profile,
    careerDNA,
    skillGap,
    latestInterview,
    targetRole,
    setProfile,
    setCareerDNA,
    setTargetRole,
    setSkillGap,
    setLatestInterview,
  } = useCareerStore();

  const [isLoading, setIsLoading] = useState(false);
  const [liveJobs, setLiveJobs] = useState([]);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    api.getProfile()
      .then((p) => {
        if (!isMounted || !p) return;
        const resolvedProfile = {
          full_name: p.full_name || user?.full_name || 'Candidate',
          email: p.email || user?.email || '',
          education_level: p.education_level || '',
          university: p.university || '',
          degree: p.degree || '',
          graduation_year: p.graduation_year || '',
          skills: p.current_skills || [],
          interests: p.interests || [],
          career_goal: p.career_goal || '',
          preferred_industry: p.preferred_industry || '',
          target_role: p.target_role || targetRole || 'Software Engineer',
          experience_level: p.experience_level || 'Mid-Level',
        };
        setProfile(resolvedProfile);

        if (p.career_dna) {
          setCareerDNA(p.career_dna);
          setTargetRole(p.career_dna.career_direction || p.target_role || 'Software Engineer');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    api.getLatestInterview()
      .then((iv) => {
        if (isMounted && iv) setLatestInterview(iv);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [user?.email, setProfile, setCareerDNA, setTargetRole, setLatestInterview]);

  const resolvedRole = targetRole || careerDNA?.career_direction || profile?.target_role || 'Software Engineer';

  useEffect(() => {
    let isMounted = true;

    api.getJobs(resolvedRole)
      .then((jobs) => {
        if (isMounted && Array.isArray(jobs)) {
          setLiveJobs(jobs.slice(0, 3));
        }
      })
      .catch(() => {});

    if (!skillGap || skillGap.target_role !== resolvedRole) {
      api.getSkillGap(resolvedRole)
        .then((sg) => {
          if (isMounted && sg) setSkillGap(sg);
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
    };
  }, [resolvedRole, skillGap, setSkillGap]);

  const userFirstName = (user?.full_name || profile?.full_name || 'Explorer').split(' ')[0];
  const resolvedExperience = careerDNA?.current_level || profile?.experience_level || 'Mid-Level';

  const readiness = Math.round(
    skillGap?.current_readiness ?? careerDNA?.career_readiness ?? 0
  );
  const strokeDashoffset = Math.max(0, Math.round(289 - (readiness / 100) * 289));

  const userSkills = profile?.skills?.length > 0
    ? profile.skills
    : (careerDNA?.strengths || []);

  const detailedReqs = (skillGap?.detailed_requirements || []).slice(0, 4);
  const weakAreas = skillGap?.missing_skills?.length ? skillGap.missing_skills : (careerDNA?.weaknesses || []);

  let completedNodesCount = 0;
  try {
    const rawCompleted = localStorage.getItem('nav_completed_mindmap_nodes');
    if (rawCompleted) {
      completedNodesCount = Object.values(JSON.parse(rawCompleted)).filter(Boolean).length;
    }
  } catch {}
  const roadmapPct = Math.min(100, Math.round((completedNodesCount / 18) * 100));

  const dynamicActions = [
    {
      title: weakAreas[0] ? `Bridge Priority Skill Gap: ${weakAreas[0]}` : `Run Live Skill Gap Matrix for ${resolvedRole}`,
      to: '/skills',
      badge: 'Skill Audit',
      badgeClass: 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300',
    },
    {
      title: `Practice ${resolvedRole} Interview with Live AI Panel`,
      to: '/interview',
      badge: latestInterview ? `Last: ${Math.round(latestInterview.overall_score)}%` : 'Live AI',
      badgeClass: 'bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300',
    },
    {
      title: `Audit Your Resume against ${resolvedRole} Requirements`,
      to: '/resume',
      badge: 'ATS Audit',
      badgeClass: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300',
    },
  ];

  return (
    <div className="space-y-8 transition-colors">
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden bg-white/80 dark:bg-slate-900/80 shadow-sm">
        <div className="space-y-1 z-10">
          <div className="flex items-center space-x-2 text-xs font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider">
            <Compass className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>{isLoading ? 'Syncing Candidate Profile...' : 'Live Career Intelligence Synced'}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Welcome back, {userFirstName}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xl">
            Readiness metrics, live AI interview evaluations, and job feed are synced for{' '}
            <strong className="text-slate-800 dark:text-slate-200">{resolvedRole}</strong> ({resolvedExperience}).
          </p>
        </div>

        <Link
          to="/roadmap"
          className="z-10 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-purple-600/25 flex items-center space-x-2 transition-all"
        >
          <span>View AI Mind Map</span>
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Candidate Profile Card */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 gap-2">
          <div className="flex items-center space-x-2">
            <Award className="w-4 h-4 text-purple-600 dark:text-cyan-400" />
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
              Candidate Profile
            </h2>
          </div>
          <Link to="/onboarding" className="text-xs text-purple-600 dark:text-cyan-400 font-bold hover:underline flex items-center space-x-1">
            <span>Update Onboarding Profile</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center space-x-1">
              <Target className="w-3.5 h-3.5 text-purple-500" />
              <span>Target Career Role</span>
            </div>
            <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{resolvedRole}</div>
            <div className="text-[11px] font-semibold text-purple-700 dark:text-purple-400">{resolvedExperience}</div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center space-x-1">
              <GraduationCap className="w-3.5 h-3.5 text-indigo-500" />
              <span>Education</span>
            </div>
            <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
              {profile?.degree || profile?.education_level || 'Not set'}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              {profile?.university ? `${profile.university} ${profile.graduation_year || ''}` : 'Complete onboarding to set'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center space-x-1">
              <Building2 className="w-3.5 h-3.5 text-cyan-500" />
              <span>Industry &amp; Goal</span>
            </div>
            <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
              {profile?.preferred_industry || 'Not specified'}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              {profile?.career_goal || 'Set career goal in onboarding'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center space-x-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Account</span>
            </div>
            <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
              {user?.full_name || profile?.full_name || 'Candidate'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {user?.email || profile?.email || ''}
            </div>
          </div>
        </div>

        <div className="pt-2">
          <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-2">
            Verified Profile Skills ({userSkills.length}):
          </div>
          <div className="flex flex-wrap gap-2">
            {userSkills.length === 0 ? (
              <span className="text-xs text-slate-400">No skills added yet. Complete Onboarding or upload a Resume.</span>
            ) : (
              userSkills.map((sk, idx) => (
                <span key={idx} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60">
                  {sk}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center space-y-3 bg-white dark:bg-slate-900/60 shadow-sm">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Role Readiness</div>
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="56" cy="56" r="46" className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="8" fill="transparent" />
              <circle
                cx="56"
                cy="56"
                r="46"
                stroke="url(#gradient-purple)"
                strokeWidth="8"
                strokeDasharray="289"
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-1000 ease-out"
              />
              <defs>
                <linearGradient id="gradient-purple" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#8B5CF6" />
                  <stop offset="100%" stopColor="#06B6D4" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute text-2xl font-extrabold text-slate-900 dark:text-white">
              {readiness}<span className="text-xs font-semibold text-slate-500 dark:text-slate-400">/100</span>
            </div>
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center space-x-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{skillGap ? 'Live AI Skill Benchmark' : 'Complete Onboarding'}</span>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2 bg-white dark:bg-slate-900/60 shadow-sm">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Target Direction</div>
          <div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white truncate">{resolvedRole}</div>
            <div className="text-xs font-bold text-purple-700 dark:text-purple-400">
              Gap Remaining: {Math.max(0, 100 - readiness)}%
            </div>
          </div>
          <Link to="/careers" className="text-xs font-bold text-purple-700 dark:text-purple-400 hover:underline flex items-center space-x-1">
            <span>Compare Recommended Roles</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2 bg-white dark:bg-slate-900/60 shadow-sm">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Mind Map Progress</div>
          <div>
            <div className="text-2xl font-extrabold text-cyan-600 dark:text-cyan-400">{roadmapPct}%</div>
            <div className="text-xs text-slate-600 dark:text-slate-400 font-medium">
              {completedNodesCount} of 18 Topics Checked
            </div>
          </div>
          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
            <div className="bg-cyan-500 h-full transition-all duration-700" style={{ width: `${roadmapPct}%` }} />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2 bg-white dark:bg-slate-900/60 shadow-sm">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Latest Interview Score</div>
          <div>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {latestInterview ? `${Math.round(latestInterview.overall_score)}%` : '—'}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 font-medium truncate">
              {latestInterview ? `${latestInterview.target_role}` : 'No session completed yet'}
            </div>
          </div>
          <Link to="/interview" className="text-xs font-bold text-purple-700 dark:text-purple-400 hover:underline flex items-center space-x-1">
            <span>Start Live AI Interview</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Skills Matrix + Milestones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
              <Target className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>Live Skill Matrix</span>
            </h3>
            <Link to="/skills" className="text-xs text-purple-700 dark:text-purple-400 font-bold hover:underline">
              Full Gap Matrix
            </Link>
          </div>

          <div className="space-y-3.5">
            {detailedReqs.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center">Loading live skill breakdown...</div>
            ) : (
              detailedReqs.map((item, idx) => {
                const pct = Math.round((item.current_level / 5) * 100);
                return (
                  <div key={idx}>
                    <div className="flex justify-between text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                      <span>{item.skill}</span>
                      <span className="text-purple-600 dark:text-cyan-400">{pct}% ({item.current_level}/5)</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-900 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-purple-600 to-cyan-500 h-full transition-all duration-700" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Next Milestones</span>
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            {dynamicActions.map((act, idx) => (
              <Link
                key={idx}
                to={act.to}
                className="glass-card p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900/50 hover:border-purple-400 transition-colors"
              >
                <div className="flex items-center space-x-3 pr-2">
                  <CheckCircle2 className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span className="text-slate-800 dark:text-slate-200 font-semibold">{act.title}</span>
                </div>
                <span className={`text-[10px] px-2.5 py-1 rounded-md font-bold whitespace-nowrap ${act.badgeClass}`}>
                  {act.badge}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Real Jobs Feed Snippet */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
            <Briefcase className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>Live Job Opportunities for {resolvedRole}</span>
          </h3>
          <Link to="/jobs" className="text-xs text-purple-700 dark:text-purple-400 font-bold hover:underline">
            Explore All Jobs
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {liveJobs.length === 0 ? (
            <div className="col-span-3 text-xs text-slate-500 py-4 text-center">Loading live job postings...</div>
          ) : (
            liveJobs.map((job) => (
              <a
                key={job.id}
                href={job.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-card p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 bg-white dark:bg-slate-900/50 hover:border-cyan-400 transition-colors"
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">{job.title}</div>
                  <span className="bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[10px] font-bold px-2.5 py-0.5 rounded-md shrink-0">
                    {Math.round(job.match_score || 80)}% Match
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  {job.company} • {job.location}
                </div>
                <div className="text-xs font-bold text-cyan-700 dark:text-cyan-400">
                  {job.salary || 'Apply on ' + job.source}
                </div>
              </a>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
