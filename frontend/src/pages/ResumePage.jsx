import React, { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useCareerStore } from '../store/useCareerStore';
import { api } from '../lib/api';
import {
  FileText,
  Upload,
  Copy,
  Check,
  FileCheck,
  Plus,
  Trash2,
  Image as ImageIcon,
  Printer,
  UserCheck,
  Briefcase,
  GraduationCap,
  Globe,
  Mail,
  Phone,
  MapPin,
  Sparkles,
  AlertCircle,
  Loader2,
  Download,
} from 'lucide-react';

const DRAFT_STORAGE_KEY = 'nav_resume_draft';

const getInitialDraft = (user, profile, targetRole) => {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          fullName: parsed.fullName || user?.full_name || profile?.full_name || '',
          targetRole: parsed.targetRole || targetRole || profile?.target_role || '',
          email: parsed.email || user?.email || profile?.email || '',
          phone: parsed.phone || '',
          location: parsed.location || '',
          linkedin: parsed.linkedin || '',
          github: parsed.github || '',
          website: parsed.website || '',
          summary: parsed.summary || '',
          skills: {
            languages: parsed.skills?.languages ?? (profile?.skills || []).join(', '),
            mlFrameworks: parsed.skills?.mlFrameworks || '',
            toolsOps: parsed.skills?.toolsOps || '',
            softSkills: parsed.skills?.softSkills || '',
          },
          experiences: Array.isArray(parsed.experiences) ? parsed.experiences : [],
          projects: Array.isArray(parsed.projects) ? parsed.projects : [],
          education: {
            degree: parsed.education?.degree || profile?.degree || '',
            institution: parsed.education?.institution || profile?.university || '',
            graduationYear: parsed.education?.graduationYear || (profile?.graduation_year ? String(profile.graduation_year) : ''),
            gpa: parsed.education?.gpa || '',
          },
          certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
        };
      }
    }
  } catch {}

  return {
    fullName: user?.full_name || profile?.full_name || '',
    targetRole: targetRole || profile?.target_role || '',
    email: user?.email || profile?.email || '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    website: '',
    summary: '',
    skills: {
      languages: (profile?.skills || []).join(', '),
      mlFrameworks: '',
      toolsOps: '',
      softSkills: '',
    },
    experiences: [],
    projects: [],
    education: {
      degree: profile?.degree || '',
      institution: profile?.university || '',
      graduationYear: profile?.graduation_year ? String(profile.graduation_year) : '',
      gpa: '',
    },
    certifications: [],
  };
};

export const ResumePage = () => {
  const { user } = useAuthStore();
  const { profile, targetRole, resumeAnalysis, setResumeAnalysis } = useCareerStore();
  const [activeTab, setActiveTab] = useState('BUILDER');
  const [isUploading, setIsUploading] = useState(false);
  const [downloadingType, setDownloadingType] = useState('');
  const [downloadNotice, setDownloadNotice] = useState('');
  const [auditError, setAuditError] = useState('');
  const photoInputRef = useRef(null);
  const resumeUploadRef = useRef(null);

  const [photoUrl, setPhotoUrl] = useState('');
  const [resumeData, setResumeData] = useState(() => getInitialDraft(user, profile, targetRole));
  const [isCopied, setIsCopied] = useState(false);

  // Sync user / profile basics into blank draft fields
  useEffect(() => {
    setResumeData((prev) => ({
      ...prev,
      fullName: prev.fullName || user?.full_name || profile?.full_name || '',
      email: prev.email || user?.email || profile?.email || '',
      targetRole: prev.targetRole || targetRole || profile?.target_role || '',
      skills: {
        ...prev.skills,
        languages: prev.skills.languages || (profile?.skills || []).join(', '),
      },
      education: {
        ...prev.education,
        degree: prev.education.degree || profile?.degree || '',
        institution: prev.education.institution || profile?.university || '',
        graduationYear: prev.education.graduationYear || (profile?.graduation_year ? String(profile.graduation_year) : ''),
      },
    }));
  }, [user, profile, targetRole]);

  // Persist draft edits locally
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(resumeData));
    } catch {}
  }, [resumeData]);

  useEffect(() => {
    api.getResumeAnalysis()
      .then((res) => {
        if (res) setResumeAnalysis(res);
      })
      .catch(() => {});
  }, [setResumeAnalysis]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setPhotoUrl(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const applyParsedAnalysisToBuilder = (parsed) => {
    if (!parsed) return;
    setResumeData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        languages: (parsed.parsed_skills || []).join(', ') || prev.skills.languages,
      },
      experiences:
        (parsed.parsed_experience || []).length > 0
          ? parsed.parsed_experience.map((exp, idx) => ({
              id: `imp-exp-${idx}-${Date.now()}`,
              title: exp.title || '',
              company: exp.company || '',
              location: '',
              startDate: exp.duration || '',
              endDate: '',
              bullets: Array.isArray(exp.highlights) ? exp.highlights : [],
            }))
          : prev.experiences,
      projects:
        (parsed.parsed_projects || []).length > 0
          ? parsed.parsed_projects.map((p, idx) => ({
              id: `imp-proj-${idx}-${Date.now()}`,
              title: p.title || '',
              techStack: Array.isArray(p.tech_stack) ? p.tech_stack.join(', ') : (p.tech_stack || ''),
              link: '',
              description: p.impact || '',
            }))
          : prev.projects,
    }));
  };

  const handleResumeFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setAuditError('');
    try {
      const result = await api.uploadResume(file, resumeData.targetRole || targetRole || 'Software Engineer');
      if (result) {
        setResumeAnalysis(result);
        setActiveTab('ANALYSIS');
      }
    } catch (err) {
      setAuditError(err.message || 'Resume parsing failed.');
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleAuditDraft = async () => {
    const markdown = generateMarkdownString();
    setIsUploading(true);
    setAuditError('');
    try {
      const result = await api.auditResumeText({
        resume_text: markdown,
        filename: `${(resumeData.fullName || 'Candidate').replace(/\s+/g, '_')}_Draft.md`,
        target_role: resumeData.targetRole || targetRole || 'Software Engineer',
      });
      if (result) {
        setResumeAnalysis(result);
        setActiveTab('ANALYSIS');
      }
    } catch (err) {
      setAuditError(err.message || 'Live ATS audit failed. Add more resume content and retry.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingType('pdf');
    setAuditError('');
    setDownloadNotice('');
    try {
      const savedName = await api.downloadResumePdf({ ...resumeData, photoUrl });
      setDownloadNotice(`Downloaded ${savedName}`);
      setTimeout(() => setDownloadNotice(''), 3500);
    } catch (err) {
      setAuditError(err.message || 'Could not generate PDF download.');
    } finally {
      setDownloadingType('');
    }
  };

  const handleDownloadDocx = async () => {
    setDownloadingType('docx');
    setAuditError('');
    setDownloadNotice('');
    try {
      const savedName = await api.downloadResumeDocx({ ...resumeData, photoUrl });
      setDownloadNotice(`Downloaded ${savedName}`);
      setTimeout(() => setDownloadNotice(''), 3500);
    } catch (err) {
      setAuditError(err.message || 'Could not generate DOCX download.');
    } finally {
      setDownloadingType('');
    }
  };

  const handleDownloadMarkdown = () => {
    const md = generateMarkdownString();
    const safeName = `${(resumeData.fullName || 'Resume').trim().replace(/[^a-zA-Z0-9_-]+/g, '_')}_Resume.md`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => window.URL.revokeObjectURL(url), 1500);
    setDownloadNotice(`Downloaded ${safeName}`);
    setTimeout(() => setDownloadNotice(''), 3500);
  };

  const handleAddExperience = () => {
    setResumeData((prev) => ({
      ...prev,
      experiences: [
        ...prev.experiences,
        {
          id: Date.now().toString(),
          title: '',
          company: '',
          location: '',
          startDate: '',
          endDate: '',
          bullets: [''],
        },
      ],
    }));
  };

  const handleRemoveExperience = (id) => {
    setResumeData((prev) => ({
      ...prev,
      experiences: prev.experiences.filter((e) => e.id !== id),
    }));
  };

  const handleAddProject = () => {
    setResumeData((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          id: Date.now().toString(),
          title: '',
          techStack: '',
          link: '',
          description: '',
        },
      ],
    }));
  };

  const handleRemoveProject = (id) => {
    setResumeData((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
  };

  const generateMarkdownString = () => {
    return `# ${resumeData.fullName || 'Candidate Name'}
${resumeData.targetRole} | ${resumeData.location} | ${resumeData.email} | ${resumeData.phone}
LinkedIn: ${resumeData.linkedin} | GitHub: ${resumeData.github}

## PROFESSIONAL SUMMARY
${resumeData.summary}

## CORE TECHNICAL SKILLS
- Languages: ${resumeData.skills.languages}
- Frameworks: ${resumeData.skills.mlFrameworks}
- Tools & Cloud: ${resumeData.skills.toolsOps}

## WORK EXPERIENCE
${resumeData.experiences
  .map(
    (e) => `### ${e.title} — ${e.company} (${e.startDate}${e.endDate ? ` - ${e.endDate}` : ''})
${e.bullets.map((b) => `- ${b}`).join('\n')}`
  )
  .join('\n\n')}

## PROJECTS
${resumeData.projects
  .map(
    (p) => `### ${p.title} (${p.techStack})
- ${p.description}`
  )
  .join('\n\n')}

## EDUCATION
- ${resumeData.education.degree} — ${resumeData.education.institution} (${resumeData.education.graduationYear})
`;
  };

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(generateMarkdownString());
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="space-y-8 transition-colors">
      <input
        ref={resumeUploadRef}
        type="file"
        accept=".pdf,.docx,.txt,.md"
        onChange={handleResumeFileUpload}
        className="hidden"
      />

      <div className="no-print flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center space-x-3">
            <FileText className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            <span>AI Resume Builder &amp; Live ATS Auditor</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Build, audit with Llama 3 &amp; Google Gemini, and export directly to selectable PDF, Word DOCX, or Markdown.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-slate-200 dark:bg-slate-900 p-1 rounded-xl border border-slate-300 dark:border-slate-800">
          <button
            onClick={() => setActiveTab('BUILDER')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center space-x-1.5 transition-all ${
              activeTab === 'BUILDER'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Resume Builder</span>
          </button>
          <button
            onClick={() => setActiveTab('ANALYSIS')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center space-x-1.5 transition-all ${
              activeTab === 'ANALYSIS'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileCheck className="w-3.5 h-3.5" />
            <span>Live ATS Audit</span>
          </button>
        </div>
      </div>

      {auditError && (
        <div className="no-print p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{auditError}</span>
        </div>
      )}

      {downloadNotice && (
        <div className="no-print p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2 font-bold">
          <Check className="w-4 h-4 shrink-0" />
          <span>{downloadNotice}</span>
        </div>
      )}

      {activeTab === 'BUILDER' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* LEFT COLUMN: FORM */}
          <div className="no-print glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 bg-white/80 dark:bg-slate-900/80 shadow-sm max-h-[820px] overflow-y-auto">
            <div className="space-y-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                <ImageIcon className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Candidate Photo &amp; Header Contact</span>
              </h3>

              <div className="flex items-center space-x-4 bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="relative">
                  {photoUrl ? (
                    <img src={photoUrl} alt="Candidate" className="w-16 h-16 rounded-full object-cover border-2 border-purple-500 shadow-md" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-purple-600 to-cyan-500 flex items-center justify-center text-white font-extrabold text-lg">
                      {(resumeData.fullName || 'C').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <button
                    onClick={() => photoInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 bg-purple-600 text-white p-1 rounded-full text-[10px] shadow-md hover:bg-purple-500"
                    title="Upload Photo"
                  >
                    <Upload className="w-3 h-3" />
                  </button>
                  <input ref={photoInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </div>
                <div className="text-xs">
                  <div className="font-bold text-slate-900 dark:text-white">Optional Headshot Photo</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Included cleanly when exporting PDF</div>
                  <button
                    onClick={() => photoInputRef.current?.click()}
                    className="mt-1 text-purple-600 dark:text-purple-400 font-bold hover:underline text-[11px]"
                  >
                    Choose Image
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Full Name</label>
                  <input
                    type="text"
                    value={resumeData.fullName}
                    onChange={(e) => setResumeData({ ...resumeData, fullName: e.target.value })}
                    placeholder="Your Full Name"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Target Role</label>
                  <input
                    type="text"
                    value={resumeData.targetRole}
                    onChange={(e) => setResumeData({ ...resumeData, targetRole: e.target.value })}
                    placeholder="Target Role"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-purple-700 dark:text-purple-400 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Email</label>
                  <input
                    type="email"
                    value={resumeData.email}
                    onChange={(e) => setResumeData({ ...resumeData, email: e.target.value })}
                    placeholder="you@email.com"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Phone</label>
                  <input
                    type="text"
                    value={resumeData.phone}
                    onChange={(e) => setResumeData({ ...resumeData, phone: e.target.value })}
                    placeholder="+1 (555) 000-0000"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Location</label>
                  <input
                    type="text"
                    value={resumeData.location}
                    onChange={(e) => setResumeData({ ...resumeData, location: e.target.value })}
                    placeholder="City, Country / Remote"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">LinkedIn</label>
                  <input
                    type="text"
                    value={resumeData.linkedin}
                    onChange={(e) => setResumeData({ ...resumeData, linkedin: e.target.value })}
                    placeholder="linkedin.com/in/username"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">GitHub</label>
                  <input
                    type="text"
                    value={resumeData.github}
                    onChange={(e) => setResumeData({ ...resumeData, github: e.target.value })}
                    placeholder="github.com/username"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Portfolio / Website</label>
                  <input
                    type="text"
                    value={resumeData.website}
                    onChange={(e) => setResumeData({ ...resumeData, website: e.target.value })}
                    placeholder="yoursite.dev"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800 text-xs">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                <FileCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Professional Summary</span>
              </h3>
              <textarea
                rows={3}
                value={resumeData.summary}
                onChange={(e) => setResumeData({ ...resumeData, summary: e.target.value })}
                placeholder="Write a concise 2-3 sentence summary highlighting your measurable technical impact..."
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl p-3 text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800 text-xs">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                <UserCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>Core Technical Skills</span>
              </h3>
              <div className="space-y-2">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Languages</label>
                  <input
                    type="text"
                    value={resumeData.skills.languages}
                    onChange={(e) => setResumeData({ ...resumeData, skills: { ...resumeData.skills, languages: e.target.value } })}
                    placeholder="Python, JavaScript, SQL..."
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Frameworks &amp; Libraries</label>
                  <input
                    type="text"
                    value={resumeData.skills.mlFrameworks}
                    onChange={(e) => setResumeData({ ...resumeData, skills: { ...resumeData.skills, mlFrameworks: e.target.value } })}
                    placeholder="React, FastAPI, PyTorch..."
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Tools, Cloud &amp; DevOps</label>
                  <input
                    type="text"
                    value={resumeData.skills.toolsOps}
                    onChange={(e) => setResumeData({ ...resumeData, skills: { ...resumeData.skills, toolsOps: e.target.value } })}
                    placeholder="Docker, AWS, Git, PostgreSQL..."
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                  <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Work Experience</span>
                </h3>
                <button onClick={handleAddExperience} className="text-purple-600 dark:text-purple-400 font-extrabold hover:underline flex items-center space-x-1 text-xs">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Experience</span>
                </button>
              </div>

              {resumeData.experiences.map((exp, idx) => (
                <div key={exp.id} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 relative">
                  <button onClick={() => handleRemoveExperience(exp.id)} className="absolute top-2 right-2 text-rose-500 hover:text-rose-700">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="grid grid-cols-2 gap-2 pr-6">
                    <input
                      type="text"
                      placeholder="Role Title"
                      value={exp.title}
                      onChange={(e) => {
                        const updated = [...resumeData.experiences];
                        updated[idx].title = e.target.value;
                        setResumeData({ ...resumeData, experiences: updated });
                      }}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white font-bold"
                    />
                    <input
                      type="text"
                      placeholder="Company"
                      value={exp.company}
                      onChange={(e) => {
                        const updated = [...resumeData.experiences];
                        updated[idx].company = e.target.value;
                        setResumeData({ ...resumeData, experiences: updated });
                      }}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      placeholder="Start (e.g. Jan 2024)"
                      value={exp.startDate}
                      onChange={(e) => {
                        const updated = [...resumeData.experiences];
                        updated[idx].startDate = e.target.value;
                        setResumeData({ ...resumeData, experiences: updated });
                      }}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      placeholder="End (e.g. Present)"
                      value={exp.endDate}
                      onChange={(e) => {
                        const updated = [...resumeData.experiences];
                        updated[idx].endDate = e.target.value;
                        setResumeData({ ...resumeData, experiences: updated });
                      }}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Quantified achievement bullets (one per line)..."
                    value={exp.bullets.join('\n')}
                    onChange={(e) => {
                      const updated = [...resumeData.experiences];
                      updated[idx].bullets = e.target.value.split('\n');
                      setResumeData({ ...resumeData, experiences: updated });
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                  <Globe className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Featured Technical Projects</span>
                </h3>
                <button onClick={handleAddProject} className="text-purple-600 dark:text-purple-400 font-extrabold hover:underline flex items-center space-x-1 text-xs">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Project</span>
                </button>
              </div>

              {resumeData.projects.map((proj, idx) => (
                <div key={proj.id} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 relative">
                  <button onClick={() => handleRemoveProject(proj.id)} className="absolute top-2 right-2 text-rose-500 hover:text-rose-700">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="grid grid-cols-2 gap-2 pr-6">
                    <input
                      type="text"
                      placeholder="Project Title"
                      value={proj.title}
                      onChange={(e) => {
                        const updated = [...resumeData.projects];
                        updated[idx].title = e.target.value;
                        setResumeData({ ...resumeData, projects: updated });
                      }}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white font-bold"
                    />
                    <input
                      type="text"
                      placeholder="Tech Stack"
                      value={proj.techStack}
                      onChange={(e) => {
                        const updated = [...resumeData.projects];
                        updated[idx].techStack = e.target.value;
                        setResumeData({ ...resumeData, projects: updated });
                      }}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Description & measurable impact"
                    value={proj.description}
                    onChange={(e) => {
                      const updated = [...resumeData.projects];
                      updated[idx].description = e.target.value;
                      setResumeData({ ...resumeData, projects: updated });
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-3 text-xs">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                <GraduationCap className="w-4 h-4 text-amber-500" />
                <span>Education</span>
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Degree"
                  value={resumeData.education.degree}
                  onChange={(e) => setResumeData({ ...resumeData, education: { ...resumeData.education, degree: e.target.value } })}
                  className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Institution"
                  value={resumeData.education.institution}
                  onChange={(e) => setResumeData({ ...resumeData, education: { ...resumeData.education, institution: e.target.value } })}
                  className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Graduation Year"
                  value={resumeData.education.graduationYear}
                  onChange={(e) => setResumeData({ ...resumeData, education: { ...resumeData.education, graduationYear: e.target.value } })}
                  className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="GPA (optional)"
                  value={resumeData.education.gpa}
                  onChange={(e) => setResumeData({ ...resumeData, education: { ...resumeData.education, gpa: e.target.value } })}
                  className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: EXPORT CONTROLS & PREVIEW */}
          <div className="space-y-4">
            <div className="no-print flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <FileCheck className="w-4 h-4 text-emerald-500" />
                <span>Live Preview &amp; Export</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleAuditDraft}
                  disabled={isUploading}
                  className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'Auditing...' : 'ATS Audit'}</span>
                </button>
                <button
                  onClick={handleCopyMarkdown}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs flex items-center space-x-1"
                >
                  {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  onClick={handleDownloadMarkdown}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs flex items-center space-x-1"
                  title="Download Markdown .md"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.md</span>
                </button>
                <button
                  onClick={handleDownloadDocx}
                  disabled={downloadingType === 'docx'}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs flex items-center space-x-1.5 shadow-md disabled:opacity-60"
                >
                  {downloadingType === 'docx' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>{downloadingType === 'docx' ? 'Exporting...' : 'Download DOCX'}</span>
                </button>
                <button
                  onClick={handleDownloadPdf}
                  disabled={downloadingType === 'pdf'}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs flex items-center space-x-1.5 shadow-lg disabled:opacity-60"
                >
                  {downloadingType === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{downloadingType === 'pdf' ? 'Building PDF...' : 'Download PDF'}</span>
                </button>
                <button
                  onClick={() => window.print()}
                  title="System Print Dialog"
                  className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Printer className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div id="printable-resume-container" className="bg-white text-slate-900 p-8 rounded-2xl shadow-xl border border-slate-200 space-y-6 text-xs font-sans max-h-[820px] overflow-y-auto">
              <div className="flex items-start justify-between pb-4 border-b-2 border-slate-800">
                <div className="space-y-1">
                  <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{resumeData.fullName || 'Your Name'}</h1>
                  <div className="text-sm font-bold text-purple-700 uppercase tracking-wider">{resumeData.targetRole || 'Target Role'}</div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 font-medium pt-1">
                    {resumeData.email && (
                      <span className="flex items-center space-x-1">
                        <Mail className="w-3 h-3 text-purple-600" />
                        <span>{resumeData.email}</span>
                      </span>
                    )}
                    {resumeData.phone && (
                      <span className="flex items-center space-x-1">
                        <Phone className="w-3 h-3 text-purple-600" />
                        <span>{resumeData.phone}</span>
                      </span>
                    )}
                    {resumeData.location && (
                      <span className="flex items-center space-x-1">
                        <MapPin className="w-3 h-3 text-purple-600" />
                        <span>{resumeData.location}</span>
                      </span>
                    )}
                  </div>
                  {(resumeData.linkedin || resumeData.github || resumeData.website) && (
                    <div className="flex flex-wrap items-center gap-3 text-[10px] text-purple-700 font-bold pt-0.5">
                      {resumeData.linkedin && <span>{resumeData.linkedin}</span>}
                      {resumeData.github && <span>{resumeData.github}</span>}
                      {resumeData.website && <span>{resumeData.website}</span>}
                    </div>
                  )}
                </div>
                {photoUrl && (
                  <img src={photoUrl} alt={resumeData.fullName} className="w-20 h-20 rounded-full object-cover border-2 border-slate-800 shadow-md shrink-0" />
                )}
              </div>

              {resumeData.summary && (
                <div className="space-y-1.5">
                  <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-300 pb-1">Professional Summary</h2>
                  <p className="text-slate-700 leading-relaxed">{resumeData.summary}</p>
                </div>
              )}

              {(resumeData.skills.languages || resumeData.skills.mlFrameworks || resumeData.skills.toolsOps) && (
                <div className="space-y-1.5">
                  <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-300 pb-1">Core Technical Skills</h2>
                  <ul className="space-y-1 text-slate-700">
                    {resumeData.skills.languages && <li><strong>Languages:</strong> {resumeData.skills.languages}</li>}
                    {resumeData.skills.mlFrameworks && <li><strong>Frameworks &amp; Libraries:</strong> {resumeData.skills.mlFrameworks}</li>}
                    {resumeData.skills.toolsOps && <li><strong>Tools &amp; Cloud:</strong> {resumeData.skills.toolsOps}</li>}
                  </ul>
                </div>
              )}

              {resumeData.experiences.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-300 pb-1">Experience</h2>
                  {resumeData.experiences.map((exp) => (
                    <div key={exp.id} className="space-y-1">
                      <div className="flex justify-between items-start font-bold text-slate-900">
                        <div>{exp.title} {exp.company ? `— ${exp.company}` : ''}</div>
                        {(exp.startDate || exp.endDate) && (
                          <div className="text-[11px] text-slate-500 font-semibold">
                            {[exp.startDate, exp.endDate].filter(Boolean).join(' - ')}
                          </div>
                        )}
                      </div>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                        {exp.bullets.filter(Boolean).map((b, i) => <li key={i}>{b}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {resumeData.projects.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-300 pb-1">Projects</h2>
                  {resumeData.projects.map((proj) => (
                    <div key={proj.id}>
                      <div className="font-bold text-slate-900">
                        {proj.title} {proj.techStack ? <span className="text-[11px] text-slate-500 font-medium">({proj.techStack})</span> : ''}
                      </div>
                      <p className="text-slate-700">{proj.description}</p>
                    </div>
                  ))}
                </div>
              )}

              {(resumeData.education.degree || resumeData.education.institution) && (
                <div className="pt-2 border-t border-slate-300">
                  <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-300 pb-1 mb-1">Education</h2>
                  <div className="font-bold text-slate-900">{resumeData.education.degree}</div>
                  <div className="text-slate-600">
                    {resumeData.education.institution}
                    {resumeData.education.graduationYear ? ` (${resumeData.education.graduationYear})` : ''}
                    {resumeData.education.gpa ? ` • GPA: ${resumeData.education.gpa}` : ''}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {resumeAnalysis
                ? <>Live AI Audit for <span className="font-bold text-slate-900 dark:text-white">{resumeAnalysis.filename}</span></>
                : 'Upload a PDF, DOCX, or TXT resume to compute genuine AI ATS scores & skill extraction.'}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {resumeAnalysis && (
                <button
                  onClick={() => {
                    applyParsedAnalysisToBuilder(resumeAnalysis);
                    setActiveTab('BUILDER');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-purple-400/50 text-purple-700 dark:text-cyan-300 font-bold text-xs hover:bg-purple-50 dark:hover:bg-purple-950/40"
                >
                  Import Audited Data to Builder
                </button>
              )}
              <button
                onClick={() => resumeUploadRef.current?.click()}
                disabled={isUploading}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg flex items-center space-x-2 transition-all disabled:opacity-50"
              >
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <span>{isUploading ? 'Parsing with Live AI...' : 'Upload PDF / DOCX Resume'}</span>
              </button>
            </div>
          </div>

          {!resumeAnalysis ? (
            <div className="p-14 text-center space-y-3 glass-panel rounded-2xl border border-slate-200 dark:border-slate-800">
              <FileCheck className="w-10 h-10 text-purple-500 mx-auto opacity-60" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">No Resume Audited Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Click "Upload PDF / DOCX Resume" above or switch to Resume Builder and click "ATS Audit".
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center space-y-2 bg-white/80 dark:bg-slate-900/80 shadow-sm">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Overall ATS Score</div>
                  <div className="text-4xl font-extrabold text-purple-600 dark:text-purple-400">
                    {Math.round(resumeAnalysis.ats_score)}<span className="text-sm text-slate-400">/100</span>
                  </div>
                </div>

                <div className="glass-card p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5 bg-white dark:bg-slate-900/60 shadow-sm">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Technical Skills</div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">{Math.round(resumeAnalysis.technical_score)}<span className="text-xs text-slate-400">/100</span></div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-purple-600 h-full" style={{ width: `${resumeAnalysis.technical_score}%` }} />
                  </div>
                </div>

                <div className="glass-card p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5 bg-white dark:bg-slate-900/60 shadow-sm">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Quantified Impact</div>
                  <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">{Math.round(resumeAnalysis.impact_score)}<span className="text-xs text-slate-400">/100</span></div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-amber-500 h-full" style={{ width: `${resumeAnalysis.impact_score}%` }} />
                  </div>
                </div>

                <div className="glass-card p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5 bg-white dark:bg-slate-900/60 shadow-sm">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Formatting &amp; Layout</div>
                  <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{Math.round(resumeAnalysis.formatting_score)}<span className="text-xs text-slate-400">/100</span></div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full" style={{ width: `${resumeAnalysis.formatting_score}%` }} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 bg-white/80 dark:bg-slate-900/80">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Extracted Verified Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {(resumeAnalysis.parsed_skills || []).map((sk, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 bg-white/80 dark:bg-slate-900/80">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Actionable AI Recommendations</h3>
                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {(resumeAnalysis.actionable_recommendations || []).map((rec, idx) => (
                      <li key={idx}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
