import React, { useEffect } from 'react';
import { Settings, Moon, Sun, Sliders } from 'lucide-react';
import { useThemeStore } from '../store/useThemeStore';
import { api } from '../lib/api';

export const SettingsPage = () => {
  const { theme, setTheme } = useThemeStore();
  const [provider, setProvider] = React.useState('llama3');
  const [llamaKey, setLlamaKey] = React.useState('');
  const [geminiKey, setGeminiKey] = React.useState('');
  const [llamaModel, setLlamaModel] = React.useState('llama-3.3-70b-versatile');
  const [llamaBaseUrl, setLlamaBaseUrl] = React.useState('https://api.groq.com/openai/v1');
  const [statusMeta, setStatusMeta] = React.useState(null);
  const [savedSuccess, setSavedSuccess] = React.useState('');
  const [errorMsg, setErrorMsg] = React.useState('');

  useEffect(() => {
    api.getAIConfig()
      .then((cfg) => {
        if (!cfg) return;
        setProvider(cfg.llm_provider || 'llama3');
        setLlamaModel(cfg.llama_model || 'llama-3.3-70b-versatile');
        setLlamaBaseUrl(cfg.llama_base_url || 'https://api.groq.com/openai/v1');
        setStatusMeta(cfg);
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setErrorMsg('');
    setSavedSuccess('');
    try {
      const updated = await api.updateAIConfig({
        llm_provider: provider,
        llama_api_key: llamaKey.trim() || undefined,
        llama_base_url: llamaBaseUrl.trim() || undefined,
        llama_model: llamaModel.trim() || undefined,
        gemini_api_key: geminiKey.trim() || undefined,
      });
      setStatusMeta(updated);
      setLlamaKey('');
      setGeminiKey('');
      setSavedSuccess('Live AI provider configuration updated!');
      setTimeout(() => setSavedSuccess(''), 3500);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update AI settings.');
    }
  };

  return (
    <div className="space-y-8 transition-colors">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center space-x-3">
          <Settings className="w-6 h-6 text-purple-600 dark:text-cyan-400" />
          <span>Platform Settings</span>
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Configure appearance, Meta Llama 3 (Groq/Ollama) credentials, and Google Gemini API keys used across live interview generation &amp; audits.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl">
        <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
            <Sun className="w-4 h-4 text-amber-500" />
            <span>Appearance &amp; Theme Mode</span>
          </h3>

          <p className="text-xs text-slate-600 dark:text-slate-400">
            Choose your preferred interface theme. Changes apply across all workspaces immediately.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <button
              onClick={() => setTheme('dark')}
              className={`p-4 rounded-xl border flex flex-col items-center space-y-2 text-center transition-all ${
                theme === 'dark'
                  ? 'bg-purple-950/50 border-purple-500 text-purple-300 shadow-lg font-bold'
                  : 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-purple-400'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-slate-950 flex items-center justify-center border border-slate-700">
                <Moon className="w-5 h-5 text-indigo-400" />
              </div>
              <div className="text-xs font-semibold">Dark Mode</div>
              <div className="text-[10px] text-slate-400">Deep slate midnight aesthetics</div>
            </button>

            <button
              onClick={() => setTheme('light')}
              className={`p-4 rounded-xl border flex flex-col items-center space-y-2 text-center transition-all ${
                theme === 'light'
                  ? 'bg-purple-50 border-purple-600 text-purple-900 shadow-lg font-bold'
                  : 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-purple-400'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center border border-slate-300">
                <Sun className="w-5 h-5 text-amber-500" />
              </div>
              <div className="text-xs font-semibold">Light Mode</div>
              <div className="text-[10px] text-slate-500">Crisp high-contrast daytime UI</div>
            </button>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/80 dark:bg-slate-900/80 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-purple-600 dark:text-cyan-400" />
              <span>Live AI Keys &amp; Engine Routing</span>
            </h3>
            <span className="text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-500/40">
              Live LLM Connected
            </span>
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Primary Question &amp; Agent Engine</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 font-bold"
              >
                <option value="llama3">Meta Llama 3 (Groq / Ollama) with Gemini Failover</option>
                <option value="gemini">Google Gemini API (gemini-flash-lite-latest)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Llama 3 Model Architecture</label>
              <select
                value={llamaModel}
                onChange={(e) => setLlamaModel(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 font-medium"
              >
                <option value="llama-3.3-70b-versatile">Meta Llama 3.3 70B Versatile (Groq)</option>
                <option value="llama-3.1-8b-instant">Meta Llama 3.1 8B Instant</option>
                <option value="llama3.2">Local Ollama Llama 3.2</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                Llama 3 / Groq API Key {statusMeta?.llama_key_preview ? `(${statusMeta.llama_key_preview})` : ''}
              </label>
              <input
                type="password"
                value={llamaKey}
                onChange={(e) => setLlamaKey(e.target.value)}
                placeholder="Paste a new gsk_... key (or leave blank to keep current)"
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                Google Gemini API Key {statusMeta?.gemini_key_preview ? `(${statusMeta.gemini_key_preview})` : ''}
              </label>
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="Paste a new AIza... key (or leave blank to keep active key)"
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Llama API Base URL</label>
              <input
                type="text"
                value={llamaBaseUrl}
                onChange={(e) => setLlamaBaseUrl(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 font-mono"
              />
            </div>

            {errorMsg && <div className="text-xs font-bold text-rose-500">{errorMsg}</div>}

            <div className="pt-2 flex items-center justify-between gap-2">
              <button
                onClick={handleSave}
                className="bg-purple-600 hover:bg-purple-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 font-extrabold px-6 py-2.5 rounded-xl shadow-md transition-all"
              >
                Save AI Configuration
              </button>

              {savedSuccess && (
                <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  ✓ {savedSuccess}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
