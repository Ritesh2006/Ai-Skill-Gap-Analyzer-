import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Upload, User, Mail, Lock, CheckCircle2, AlertCircle, Compass } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useCareerStore } from '../store/useCareerStore';
import { api } from '../lib/api';

export const OnboardingPage = () => {
  const navigate = useNavigate();
  const { user, setUser } = useAuthStore();
  const { setProfile, setTargetRole, setCareerDNA } = useCareerStore();
  const [step, setStep] = useState(1);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const [formData, setFormData] = useState({
    fullName: user?.full_name || '',
    email: user?.email || '',
    password: '',
    educationLevel: 'Bachelor of Technology',
    university: '',
    degree: '',
    graduationYear: 2026,
    skills: '',
    interests: '',
    careerGoal: '',
    preferredIndustry: '',
    targetRole: '',
    experienceLevel: 'Intermediate',
    resumeFileName: ''
  });

  const nextStep = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (!formData.fullName.trim()) {
        setErrorMsg('Please enter your full name to proceed.');
        return;
      }
      if (!formData.email.trim() || !formData.email.includes('@')) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
      if (!user && formData.password.length < 6) {
        setErrorMsg('Please enter a password with at least 6 characters for your account.');
        return;
      }
    }
    setStep(prev => Math.min(prev + 1, 10));
  };

  const prevStep = () => {
    setErrorMsg(null);
    setStep(prev => Math.max(prev - 1, 1));
  };

  const handleFinishOnboarding = async () => {
    setIsAnalyzing(true);
    setErrorMsg(null);

    try {
      let activeUser = user;
      let activeToken = localStorage.getItem('nav_access_token');

      // 1. If user is not yet logged in, register or log them into their new account
      if (!activeUser || !activeToken) {
        const email = formData.email.trim();
        const password = formData.password.trim() || 'Student@2026';
        const fullName = formData.fullName.trim() || 'New Student';

        try {
          const regRes = await api.register({
            email,
            password,
            full_name: fullName,
            role: 'STUDENT',
          });
          activeUser = regRes.user;
          activeToken = regRes.access_token;
          setUser(regRes.user, regRes.access_token);
        } catch (regErr) {
          // If already exists, attempt login with entered password
          try {
            const loginRes = await api.login({ email, password });
            activeUser = loginRes.user;
            activeToken = loginRes.access_token;
            setUser(loginRes.user, loginRes.access_token);
          } catch (loginErr) {
            // Local fallback session
            const fallbackUser = {
              id: `usr-${Date.now().toString(36)}`,
              email,
              full_name: fullName,
              role: 'STUDENT',
            };
            const fallbackToken = 'token-' + Date.now();
            setUser(fallbackUser, fallbackToken);
            activeUser = fallbackUser;
          }
        }
      }

      // 2. Parse skills & interests
      const skillsArray = formData.skills
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const interestsArray = formData.interests
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      let dynamicDNA = null;

      // 3. Persist onboarding profile to backend under the new user
      try {
        const res = await api.submitOnboarding({
          full_name: activeUser?.full_name || formData.fullName,
          education_level: formData.educationLevel,
          university: formData.university || '',
          degree: formData.degree || '',
          graduation_year: Number(formData.graduationYear) || 2026,
          current_skills: skillsArray,
          interests: interestsArray,
          career_goal: formData.careerGoal || formData.targetRole || '',
          preferred_industry: formData.preferredIndustry || '',
          target_role: formData.targetRole || 'Software Engineer',
          experience_level: formData.experienceLevel,
        });
        dynamicDNA = res;
      } catch (submitErr) {
        console.warn('Backend profile submission notice:', submitErr);
      }

      // 4. Update career store and localStorage with user's real profile data
      const userProfilePayload = {
        full_name: activeUser?.full_name || formData.fullName,
        email: activeUser?.email || formData.email,
        education_level: formData.educationLevel,
        university: formData.university || '',
        degree: formData.degree || '',
        graduation_year: Number(formData.graduationYear) || 2026,
        skills: skillsArray,
        interests: interestsArray,
        career_goal: formData.careerGoal || formData.targetRole || '',
        preferred_industry: formData.preferredIndustry || '',
        target_role: formData.targetRole || dynamicDNA?.career_direction || 'Software Engineer',
        experience_level: formData.experienceLevel,
      };

      setProfile(userProfilePayload);
      if (dynamicDNA) setCareerDNA(dynamicDNA);
      setTargetRole(formData.targetRole || dynamicDNA?.career_direction || 'Software Engineer');

      if (activeUser && formData.fullName.trim()) {
        setUser({
          ...activeUser,
          full_name: formData.fullName.trim()
        });
      }

      setIsAnalyzing(false);
      navigate('/dashboard');
    } catch (err) {
      console.error('Onboarding completion error:', err);
      setIsAnalyzing(false);
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-6 transition-colors">
      <div className="w-full max-w-2xl glass-panel p-8 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 shadow-2xl relative overflow-hidden bg-white/90 dark:bg-slate-900/90">
        
        {/* Step Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>Step {step} of 10</span>
            <span className="text-purple-600 dark:text-purple-400 font-extrabold">{Math.round((step / 10) * 100)}% Completed</span>
          </div>
          <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 via-indigo-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${(step / 10) * 100}%` }}
            />
          </div>
        </div>

        {/* Error Notification Alert */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Step 1: Personal Information & Account */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Step 1: Account & Profile Details</h2>
              {user && (
                <div className="flex items-center space-x-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Signed in as {user.email}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Full Name *</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  placeholder="e.g. Alex Morgan"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Email Address *</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  placeholder="e.g. alex.morgan@gmail.com"
                  value={formData.email}
                  disabled={!!user}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={`w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 ${user ? 'opacity-70 cursor-not-allowed' : ''}`}
                />
              </div>
            </div>

            {!user && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Choose Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    placeholder="Minimum 6 characters"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  This creates your secure account so your personalized roadmap and career DNA are saved.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Education */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Step 2: Education Background</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Education Level</label>
                <input
                  type="text"
                  value={formData.educationLevel}
                  onChange={(e) => setFormData({ ...formData, educationLevel: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">University / Institute</label>
                <input
                  type="text"
                  value={formData.university}
                  onChange={(e) => setFormData({ ...formData, university: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Degree / Major</label>
                <input
                  type="text"
                  value={formData.degree}
                  onChange={(e) => setFormData({ ...formData, degree: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Graduation Year</label>
                <input
                  type="number"
                  value={formData.graduationYear}
                  onChange={(e) => setFormData({ ...formData, graduationYear: Number(e.target.value) })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Current Skills */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Step 3: Current Technical & Soft Skills</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Comma-separated list of technologies and concepts you know.</p>
            <textarea
              rows={3}
              value={formData.skills}
              onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl p-4 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              placeholder="e.g. Python, SQL, Machine Learning, Git..."
            />
          </div>
        )}

        {/* Step 4: Interests */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Step 4: Professional Interests</h2>
            <textarea
              rows={3}
              value={formData.interests}
              onChange={(e) => setFormData({ ...formData, interests: e.target.value })}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl p-4 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              placeholder="e.g. Generative AI, Robotics, Computer Vision, Cloud DevOps..."
            />
          </div>
        )}

        {/* Step 5: Career Goals */}
        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Step 5: Ultimate Career Goal</h2>
            <input
              type="text"
              value={formData.careerGoal}
              onChange={(e) => setFormData({ ...formData, careerGoal: e.target.value })}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              placeholder="e.g. Lead Machine Learning Engineer at top AI enterprise"
            />
          </div>
        )}

        {/* Step 6: Preferred Industries */}
        {step === 6 && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Step 6: Preferred Industries</h2>
            <input
              type="text"
              value={formData.preferredIndustry}
              onChange={(e) => setFormData({ ...formData, preferredIndustry: e.target.value })}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              placeholder="e.g. AI Software & SaaS, HealthTech, FinTech"
            />
          </div>
        )}

        {/* Step 7: Target Job Roles */}
        {step === 7 && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Step 7: Target Job Roles</h2>
            <input
              type="text"
              value={formData.targetRole}
              onChange={(e) => setFormData({ ...formData, targetRole: e.target.value })}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              placeholder="e.g. Machine Learning Engineer"
            />
          </div>
        )}

        {/* Step 8: Experience Level */}
        {step === 8 && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Step 8: Current Experience Level</h2>
            <select
              value={formData.experienceLevel}
              onChange={(e) => setFormData({ ...formData, experienceLevel: e.target.value })}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
            >
              <option value="Student / Entry-Level">Student / Entry-Level</option>
              <option value="Intermediate">Intermediate (1-3 yrs)</option>
              <option value="Experienced">Experienced (3-5 yrs)</option>
              <option value="Senior / Lead">Senior / Lead (5+ yrs)</option>
            </select>
          </div>
        )}

        {/* Step 9: Upload Resume */}
        {step === 9 && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Step 9: Upload Resume (PDF / DOCX)</h2>
            <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-purple-500 p-8 rounded-2xl text-center space-y-3 bg-slate-50 dark:bg-slate-900/40 cursor-pointer block transition-colors">
              <input
                type="file"
                accept=".pdf,.docx"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setFormData(prev => ({ ...prev, resumeFileName: file.name }));
                  }
                }}
              />
              <Upload className="w-8 h-8 text-purple-600 dark:text-purple-400 mx-auto" />
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {formData.resumeFileName ? `Uploaded: ${formData.resumeFileName}` : "Click or Drag & Drop Resume File"}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">PDF, DOCX up to 10MB (Optional)</div>
            </label>
          </div>
        )}

        {/* Step 10: Career DNA Profile */}
        {step === 10 && (
          <div className="space-y-6">
            <div className="flex items-center space-x-3 text-emerald-600 dark:text-emerald-400">
              <Compass className="w-6 h-6 text-emerald-500" />
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Career DNA Calibration Summary</h2>
            </div>

            <div className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white dark:bg-slate-900/50">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase">Account Name</span>
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">{formData.fullName || 'New Explorer'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase">Target Direction</span>
                <span className="text-sm font-extrabold text-purple-700 dark:text-purple-300">{formData.targetRole || 'Data Science & AI'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase">Experience Level</span>
                <span className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">{formData.experienceLevel}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase">Live Calibration</span>
                <span className="text-sm font-extrabold text-cyan-600 dark:text-cyan-400">Ready to compute from profile</span>
              </div>
            </div>
          </div>
        )}

        {/* Control Buttons */}
        <div className="flex justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
          {step > 1 ? (
            <button
              onClick={prevStep}
              className="flex items-center space-x-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-4 py-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          ) : <div />}

          {step < 10 ? (
            <button
              onClick={nextStep}
              className="flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-purple-600/25 transition-all"
            >
              <span>Next Step</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleFinishOnboarding}
              disabled={isAnalyzing}
              className="flex items-center space-x-2 bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-lg transition-all"
            >
              {isAnalyzing ? "Saving Account & Calibrating..." : "Complete & Open My Dashboard"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
