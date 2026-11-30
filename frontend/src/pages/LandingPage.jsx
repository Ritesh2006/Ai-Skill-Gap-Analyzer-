import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Target, 
  Compass, 
  Video, 
  ArrowRight, 
  AlertCircle,
  Play
} from 'lucide-react';
import { Footer } from '../components/layout/Footer';
import { useAuthStore } from '../store/useAuthStore';
import { api } from '../lib/api';

export const LandingPage = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* Hero Section */}
      <section className="relative pt-20 pb-20 px-6 text-center overflow-hidden">
        {/* Ambient background glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-500/10 dark:bg-purple-600/15 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/3 w-[400px] h-[400px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto space-y-6 relative z-10"
        >
          <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full glass-panel border border-purple-300 dark:border-purple-500/30 text-purple-700 dark:text-purple-300 text-xs font-bold shadow-md bg-white/80 dark:bg-slate-900/80">
            <Compass className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span>CAREER INTELLIGENCE & BENCHMARKING PLATFORM</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight text-slate-900 dark:text-white">
            Understand your potential.<br />
            Discover your path.<br />
            <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">
              Build your future.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto font-normal leading-relaxed">
            Discover the right career, understand your skill gaps, build a personalized learning roadmap, and practice with an AI interviewer that feels remarkably human.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              to="/onboarding"
              className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold px-8 py-3.5 rounded-xl shadow-xl shadow-purple-600/30 flex items-center justify-center space-x-2 transition-all transform hover:-translate-y-0.5"
            >
              <span>Start Career Analysis</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/interview"
              className="w-full sm:w-auto glass-panel bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold px-8 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700/80 flex items-center justify-center space-x-2 transition-all shadow-sm"
            >
              <Video className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Try Live Human Mock Interview</span>
            </Link>
          </div>

          {/* Interactive Feature Metrics Preview */}
          <div className="pt-12 grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
            <motion.div whileHover={{ scale: 1.03 }} className="glass-card p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-sm">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">94.2%</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">ATS Resume Parse Accuracy</div>
            </motion.div>
            <motion.div whileHover={{ scale: 1.03 }} className="glass-card p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-sm">
              <div className="text-2xl font-extrabold text-purple-600 dark:text-purple-400">10 AI Agents</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Orchestrated Multi-Agent DAG</div>
            </motion.div>
            <motion.div whileHover={{ scale: 1.03 }} className="glass-card p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-sm">
              <div className="text-2xl font-extrabold text-cyan-600 dark:text-cyan-400">Live Human</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Reactive Video Interviewer</div>
            </motion.div>
            <motion.div whileHover={{ scale: 1.03 }} className="glass-card p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-sm">
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">Enterprise AI</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Gemini Intelligence Engine</div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* Product Modules Grid */}
      <section id="features" className="py-16 px-6 max-w-7xl mx-auto space-y-12">
        <div className="text-center space-y-3">
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">Enterprise Career Intelligence Suite</h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm max-w-xl mx-auto">
            Not a simple chatbot wrapper. A robust career intelligence platform engineered for students & professionals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div id="agents" whileHover={{ y: -5 }} className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm hover:border-purple-400">
            <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/40 border border-purple-300 dark:border-purple-500/30 flex items-center justify-center text-purple-600 dark:text-purple-400">
              <Target className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">AI Resume Generator</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Parse and generate ATS-optimized resumes with targeted bullet point rewrites, category scoring, and instant PDF preview downloads.
            </p>
          </motion.div>

          <motion.div whileHover={{ y: -5 }} className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm hover:border-cyan-400">
            <div className="w-12 h-12 rounded-xl bg-cyan-100 dark:bg-cyan-900/40 border border-cyan-300 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
              <Compass className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Interactive Mind Map Roadmap</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Visualize your step-by-step career progression in an interactive visual tree diagram with branch connections and milestone tracking.
            </p>
          </motion.div>

          <motion.div id="interview" whileHover={{ y: -5 }} className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm hover:border-indigo-400">
            <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 border border-indigo-300 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Video className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Live Human Interview Studio</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Practice adaptive mock interviews with a photorealistic reactive human interviewer. Real-time voice recognition, natural expressions, and detailed scoring.
            </p>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export const LoginPage = () => {
  const navigate = useNavigate();
  const { setUser, quickDemoLogin } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.login({ email: email.trim(), password });
      setUser(res.user, res.access_token);
      navigate('/dashboard');
    } catch (err) {
      setError(err?.message || 'Invalid email or password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoSignIn = async () => {
    setIsLoading(true);
    try {
      const res = await api.login({ email: 'alex@example.com', password: 'demo123' });
      setUser(res.user, res.access_token);
      navigate('/dashboard');
    } catch {
      quickDemoLogin();
      navigate('/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillDemo = () => {
    setEmail('alex@example.com');
    setPassword('demo123');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] flex items-center justify-center p-6 transition-colors">
      <div className="w-full max-w-md glass-panel p-8 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 bg-white/90 dark:bg-slate-900/90 shadow-2xl">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Welcome Back</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Sign in to access your AI career navigator dashboard</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
            <input
              type="email"
              placeholder="e.g. your.email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              required
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Password</label>
              <button
                type="button"
                onClick={handleFillDemo}
                className="text-[11px] text-purple-600 dark:text-cyan-400 font-bold hover:underline"
              >
                Auto-fill demo (alex@example.com)
              </button>
            </div>
            <input
              type="password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold py-3 rounded-xl shadow-lg shadow-purple-600/25 transition-all text-sm disabled:opacity-60"
          >
            {isLoading ? "Signing In..." : "Sign In to Platform"}
          </button>
        </form>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <button
            type="button"
            onClick={handleDemoSignIn}
            className="w-full py-2.5 px-4 rounded-xl border border-dashed border-cyan-500/60 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-950/30 text-xs font-bold flex items-center justify-center space-x-2 transition-all"
          >
            <Play className="w-3.5 h-3.5" />
            <span>1-Click Quick Demo Sign-In</span>
          </button>

          <div className="text-center text-xs text-slate-500 dark:text-slate-400">
            Don't have an account? <Link to="/register" className="text-purple-600 dark:text-purple-400 font-bold hover:underline">Register here</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { setUser } = useAuthStore();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !email.trim() || !password) {
      setError('Please fill out all required fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.register({
        email: email.trim(),
        password,
        full_name: fullName.trim(),
        role: 'STUDENT',
      });
      setUser(res.user, res.access_token);
      navigate('/onboarding');
    } catch (err) {
      setError(err?.message || 'Failed to create account. Email may already be registered.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] flex items-center justify-center p-6 transition-colors">
      <div className="w-full max-w-md glass-panel p-8 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 bg-white/90 dark:bg-slate-900/90 shadow-2xl">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Create Account</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Join thousands of students and engineers advancing their careers</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label>
            <input
              type="text"
              placeholder="e.g. Alex Morgan"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
            <input
              type="email"
              placeholder="e.g. alex.morgan@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
            <input
              type="password"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold py-3 rounded-xl shadow-lg shadow-purple-600/25 transition-all text-sm disabled:opacity-60"
          >
            {isLoading ? "Creating Account..." : "Create Account & Start Onboarding"}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 dark:text-slate-400">
          Already have an account? <Link to="/login" className="text-purple-600 dark:text-purple-400 font-bold hover:underline">Sign In here</Link>
        </div>
      </div>
    </div>
  );
};
