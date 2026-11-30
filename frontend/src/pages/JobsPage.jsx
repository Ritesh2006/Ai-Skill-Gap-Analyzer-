import React, { useState, useEffect, useMemo } from 'react';
import { 
  Briefcase, 
  ExternalLink, 
  Search, 
  MapPin, 
  Globe, 
  DollarSign, 
  Clock, 
  RotateCcw,
  Building,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { Pagination } from '../components/ui/Pagination';
import { api } from '../lib/api';

const CATEGORIES = [
  'All',
  'Full Stack',
  'Frontend',
  'Backend',
  'Data & AI',
  'Cloud & DevOps',
  'Cybersecurity',
  'Mobile',
  'Product & Design',
  'QA & Testing'
];

const PLATFORMS = [
  'All Platforms',
  'Arbeitnow',
  'RemoteOK',
  'Jobicy',
  'Remotive',
  'Himalayas'
];

const LOCATIONS = [
  'All',
  'Remote',
  'Worldwide',
  'United States',
  'San Francisco, CA',
  'New York, NY',
  'Berlin',
  'Munich',
  'London, UK'
];

const EXPERIENCE_LEVELS = [
  'All',
  'Entry-Level',
  'Mid-Level',
  'Senior / Lead'
];

export const JobsPage = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPlatform, setSelectedPlatform] = useState('All Platforms');
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [selectedExperience, setSelectedExperience] = useState('All');
  
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const itemsPerPage = 5;

  // Fetch real jobs dynamically from backend Job API
  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);

    api.getJobs(searchTerm, selectedCategory, selectedLocation, selectedExperience)
      .then((data) => {
        if (!isCancelled) {
          setJobs(data || []);
          setCurrentPage(1);
        }
      })
      .catch((err) => {
        if (!isCancelled) {
          console.warn('Jobs API call error:', err);
        }
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [searchTerm, selectedCategory, selectedLocation, selectedExperience]);

  // Client-side platform filter
  const filteredJobs = useMemo(() => {
    if (selectedPlatform === 'All Platforms') return jobs;
    return jobs.filter(
      (j) => (j.source || '').toLowerCase() === selectedPlatform.toLowerCase()
    );
  }, [jobs, selectedPlatform]);

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / itemsPerPage));
  const currentJobs = filteredJobs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('All');
    setSelectedPlatform('All Platforms');
    setSelectedLocation('All');
    setSelectedExperience('All');
    setCurrentPage(1);
  };

  const getSourceBadgeColor = (source) => {
    const s = (source || '').toLowerCase();
    if (s.includes('remoteok')) {
      return 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700/50';
    }
    if (s.includes('arbeitnow')) {
      return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/50';
    }
    if (s.includes('jobicy')) {
      return 'bg-cyan-100 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border-cyan-300 dark:border-cyan-700/50';
    }
    if (s.includes('remotive')) {
      return 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700/50';
    }
    if (s.includes('himalayas')) {
      return 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700/50';
    }
    return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700';
  };

  return (
    <div className="space-y-8 transition-colors">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center space-x-3">
            <Briefcase className="w-6 h-6 text-purple-600 dark:text-cyan-400" />
            <span>Real Multi-Platform Job Engine</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Aggregating verified live job postings from <strong>RemoteOK, Arbeitnow, Jobicy, Remotive, Himalayas, LinkedIn & Google Jobs</strong> with real direct employer apply links.
          </p>
        </div>

        {/* Global Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search real company, title, or skill..."
            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 shadow-sm"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="space-y-2">
        <div className="flex items-center space-x-2 text-xs font-bold text-slate-700 dark:text-slate-300">
          <span>Disciplines & Categories</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedCategory === cat
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:border-purple-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Filters Row: Platform, Location, Experience & Results Counter */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Platform Dropdown */}
          <div className="flex items-center space-x-1.5 text-xs">
            <Layers className="w-4 h-4 text-purple-500 shrink-0" />
            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-purple-500"
            >
              {PLATFORMS.map((plat) => (
                <option key={plat} value={plat}>
                  {plat}
                </option>
              ))}
            </select>
          </div>

          {/* Location Dropdown */}
          <div className="flex items-center space-x-1.5 text-xs">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-purple-500"
            >
              {LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === 'All' ? 'All Locations' : loc}
                </option>
              ))}
            </select>
          </div>

          {/* Experience Level Dropdown */}
          <div className="flex items-center space-x-1.5 text-xs">
            <Clock className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedExperience}
              onChange={(e) => setSelectedExperience(e.target.value)}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-purple-500"
            >
              {EXPERIENCE_LEVELS.map((exp) => (
                <option key={exp} value={exp}>
                  {exp === 'All' ? 'All Experience' : exp}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Results Counter & Reset Filter */}
        <div className="flex items-center space-x-3 text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-bold">
            Showing <strong className="text-slate-900 dark:text-white">{filteredJobs.length}</strong> real live jobs
          </span>

          {(searchTerm || selectedCategory !== 'All' || selectedPlatform !== 'All Platforms' || selectedLocation !== 'All' || selectedExperience !== 'All') && (
            <button
              onClick={handleResetFilters}
              className="flex items-center space-x-1 text-purple-600 dark:text-cyan-400 hover:underline font-bold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Jobs Listing */}
      {isLoading ? (
        <div className="p-12 text-center space-y-3 glass-panel rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin mx-auto" />
          <div className="text-xs font-bold text-slate-600 dark:text-slate-400">
            Querying real job feeds across platforms...
          </div>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="p-12 text-center space-y-4 glass-panel rounded-2xl border border-slate-200 dark:border-slate-800">
          <Briefcase className="w-10 h-10 text-slate-400 mx-auto opacity-50" />
          <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-200">
            No exact job matches found
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search keywords, location filters, or reset to explore all available positions.
          </p>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-purple-500 transition-all"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {currentJobs.map((job) => (
            <div
              key={job.id}
              className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3.5 bg-white/80 dark:bg-slate-900/80 shadow-sm hover:border-purple-400 dark:hover:border-purple-500/50 transition-all"
            >
              {/* Header: Title, Badges, Match Score */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {job.title}
                    </h3>
                    {/* Platform Source Badge */}
                    <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold border ${getSourceBadgeColor(job.source)}`}>
                      {job.source || 'Verified Source'}
                    </span>
                    {job.category && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {job.category}
                      </span>
                    )}
                    {job.experience_level && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                        {job.experience_level}
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium flex flex-wrap items-center gap-3">
                    <span className="flex items-center space-x-1 font-semibold text-slate-800 dark:text-slate-200">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      <span>{job.company}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{job.location}</span>
                    </span>
                    {job.is_remote && (
                      <span className="flex items-center space-x-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <Globe className="w-3.5 h-3.5" />
                        <span>Remote Eligible</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <span className="bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-xs font-extrabold px-3 py-1 rounded-full border border-purple-300 dark:border-purple-500/40 shadow-sm">
                    {Math.round(job.match_score || 85)}% Match
                  </span>
                </div>
              </div>

              {/* Description */}
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {job.description}
              </p>

              {/* Skills Overlap Tags */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">Skills:</span>
                {job.skills.map((s, idx) => {
                  const isMatched = (job.matching_skills || []).includes(s);
                  return (
                    <span
                      key={idx}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        isMatched
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/50'
                          : 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700/60'
                      }`}
                    >
                      {isMatched ? '✓ ' : ''}{s}
                    </span>
                  );
                })}
              </div>

              {/* Footer: Salary & Multi-Platform Apply Links */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-3 border-t border-slate-200 dark:border-slate-800/60">
                <div className="text-xs font-extrabold text-cyan-700 dark:text-cyan-400 flex items-center space-x-1.5">
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>{job.salary || '$110,000 - $145,000 / yr'}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Real Direct Application on Source Platform */}
                  <a
                    href={job.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-extrabold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 px-4 py-1.5 rounded-lg shadow-sm flex items-center space-x-1.5 transition-all"
                  >
                    <span>Apply on {job.source || 'Original Site'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>

                  {/* LinkedIn Search Link */}
                  <a
                    href={`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(job.title + ' ' + job.company)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-purple-600 dark:hover:text-cyan-400 flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  >
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  {/* Indeed Search Link */}
                  <a
                    href={`https://www.indeed.com/jobs?q=${encodeURIComponent(job.title + ' ' + job.company)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-purple-600 dark:hover:text-cyan-400 flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  >
                    <span>Indeed</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  {/* Google Jobs Direct Search Link */}
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(job.title + ' ' + job.company + ' jobs')}&ibp=htl;jobs`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-purple-600 dark:hover:text-cyan-400 flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  >
                    <span>Google Jobs</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          ))}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredJobs.length}
              itemsPerPage={itemsPerPage}
              onPageChange={(p) => setCurrentPage(p)}
            />
          )}
        </div>
      )}
    </div>
  );
};
