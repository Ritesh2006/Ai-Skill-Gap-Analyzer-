import React, { useState } from 'react';
import { Compass, Github, Twitter, Linkedin, Shield, FileText, Lock, X, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const Footer = () => {
  const currentYear = new Date().getFullYear();
  const [activeModal, setActiveModal] = useState(null);

  return (
    <footer className="glass-panel border-t border-slate-200 dark:border-slate-800/80 mt-20 px-8 py-10 text-slate-600 dark:text-slate-400 text-xs transition-colors">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="flex items-center space-x-2 text-slate-900 dark:text-white font-bold text-base">
            <Compass className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <span>AI Life & Career Navigator</span>
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
            Understand your potential. Discover your path. Build your future with venture-grade career intelligence and Google Gemini multi-agent systems.
          </p>
        </div>

        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-200 uppercase tracking-wider mb-3 text-[11px]">Product Modules</div>
          <ul className="space-y-2 text-slate-600 dark:text-slate-400">
            <li className="hover:text-purple-600 dark:hover:text-cyan-400 cursor-pointer">Executive Mind Map Generator</li>
            <li className="hover:text-purple-600 dark:hover:text-cyan-400 cursor-pointer">ATS Resume Intelligence</li>
            <li className="hover:text-purple-600 dark:hover:text-cyan-400 cursor-pointer">Hybrid Career Match Engine</li>
            <li className="hover:text-purple-600 dark:hover:text-cyan-400 cursor-pointer">Live Human AI Mock Interview</li>
          </ul>
        </div>

        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-200 uppercase tracking-wider mb-3 text-[11px]">Architecture</div>
          <ul className="space-y-2 text-slate-600 dark:text-slate-400">
            <li>Google Gemini AI & LLaMA 3.3</li>
            <li>Nginx Layer 7 Load Balancer</li>
            <li>Async MongoDB 7.0 Cluster</li>
            <li>Realtime Human Audio/Video Studio</li>
          </ul>
        </div>

        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-200 uppercase tracking-wider mb-3 text-[11px]">Connect & Code</div>
          <div className="flex space-x-4 text-slate-700 dark:text-slate-400 mb-3">
            <a 
              href="https://github.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:text-purple-600 dark:hover:text-cyan-400 transition-colors"
              title="GitHub"
            >
              <Github className="w-4 h-4" />
            </a>
            <a 
              href="https://twitter.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:text-purple-600 dark:hover:text-cyan-400 transition-colors"
              title="Twitter / X"
            >
              <Twitter className="w-4 h-4" />
            </a>
            <a 
              href="https://linkedin.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:text-purple-600 dark:hover:text-cyan-400 transition-colors"
              title="LinkedIn"
            >
              <Linkedin className="w-4 h-4" />
            </a>
          </div>
          <div className="text-[11px] text-slate-500">
            Status: <span className="text-emerald-500 font-bold">100% Operational</span>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800/60 mt-8 pt-6 flex flex-col md:flex-row items-center justify-between text-slate-500">
        <div>© {currentYear} AI Life & Career Navigator Inc. All rights reserved.</div>
        <div className="flex space-x-6 mt-3 md:mt-0 font-semibold text-xs">
          <button 
            onClick={() => setActiveModal('privacy')}
            className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
          >
            Privacy Policy
          </button>
          <button 
            onClick={() => setActiveModal('terms')}
            className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
          >
            Terms of Service
          </button>
          <button 
            onClick={() => setActiveModal('security')}
            className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
          >
            Security & Compliance
          </button>
        </div>
      </div>

      {/* LEGAL & POLICY MODALS */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-xl glass-panel p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  {activeModal === 'privacy' && <Shield className="w-5 h-5 text-purple-600 dark:text-cyan-400" />}
                  {activeModal === 'terms' && <FileText className="w-5 h-5 text-purple-600 dark:text-cyan-400" />}
                  {activeModal === 'security' && <Lock className="w-5 h-5 text-emerald-500" />}
                  <h3 className="font-extrabold text-base">
                    {activeModal === 'privacy' && 'Privacy Policy'}
                    {activeModal === 'terms' && 'Terms of Service'}
                    {activeModal === 'security' && 'Security & Data Protection'}
                  </h3>
                </div>
                <button 
                  onClick={() => setActiveModal(null)}
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-3 leading-relaxed max-h-80 overflow-y-auto pr-2">
                {activeModal === 'privacy' && (
                  <>
                    <p><strong>1. Data Confidentiality:</strong> Your resume, career preferences, and interview audio traces are strictly private. We never sell, lease, or monetize your individual profile data.</p>
                    <p><strong>2. AI Processing:</strong> Learning roadmaps and ATS resume improvements are synthesized via encrypted API requests to Google Gemini and LLaMA 3 models without storing training corpus data.</p>
                    <p><strong>3. Storage & Encryption:</strong> All account data is stored in encrypted MongoDB Atlas clusters with industry-standard TLS 1.3 transport encryption.</p>
                  </>
                )}

                {activeModal === 'terms' && (
                  <>
                    <p><strong>1. Acceptable Use:</strong> AI Life & Career Navigator is provided for personalized career development, interview preparation, and technical syllabus exploration.</p>
                    <p><strong>2. AI Recommendations:</strong> Skill gap ratings, interview scores, and match percentages are algorithmic approximations generated by AI models to assist your career journey.</p>
                    <p><strong>3. Intellectual Property:</strong> All Mind Map curriculums, AI interview pipelines, and platform code are proprietary to AI Life & Career Navigator.</p>
                  </>
                )}

                {activeModal === 'security' && (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400 font-bold">
                        <CheckCircle className="w-4 h-4" />
                        <span>Bcrypt Password Hashing (Salt Rounds: 12)</span>
                      </div>
                      <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400 font-bold">
                        <CheckCircle className="w-4 h-4" />
                        <span>JWT Authentication with Cryptographic Verification</span>
                      </div>
                      <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400 font-bold">
                        <CheckCircle className="w-4 h-4" />
                        <span>Nginx Layer 7 Load Balancing & Rate Limiting</span>
                      </div>
                      <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400 font-bold">
                        <CheckCircle className="w-4 h-4" />
                        <span>MongoDB Atlas Database with SSL/TLS Handshake</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-right">
                <button
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-xl bg-purple-600 dark:bg-cyan-500 hover:bg-purple-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 font-extrabold text-xs"
                >
                  Close & Accept
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </footer>
  );
};
