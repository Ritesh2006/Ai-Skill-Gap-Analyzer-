import React, { useEffect, useState, useRef } from 'react';
import { Mic, Volume2, Sparkles, UserCheck } from 'lucide-react';
import {
  INTERVIEWER_PERSONAS,
  loadPersonaRigAssets,
  drawRiggedPortraitFrame,
  buildWordVisemeTimeline,
  sampleVisemeTimeline,
} from './facialRig';

const expSmooth = (current, target, dtMs, tauMs) => {
  if (tauMs <= 0) return target;
  const k = 1 - Math.exp(-dtMs / tauMs);
  return current + (target - current) * k;
};

const isEmphaticWord = (word = '', isQuestion = false) => {
  const letters = word.replace(/[^a-zA-Z]/g, '');
  if (letters.length >= 6) return true;
  if (isQuestion && /^(what|why|how|where|when|which|could|would|can|tell|explain|walk|describe)/i.test(letters)) {
    return true;
  }
  return false;
};

/**
 * Live 60 FPS 2D Photoreal Human Video Interviewer Canvas Component.
 * Drives phoneme-synchronized viseme articulation, natural upper-face emotion,
 * asymmetric involuntary eye blinks, and neck-pivoted conversational motion.
 */
export const LiveHumanInterviewer = ({
  interviewerState = 'IDLE',
  interviewerName,
  spokenText = '',
  activeWordIndex = -1,
  speechWordEvent = null,
  speechPaused = false,
  activeVoiceLabel = '',
  candidateSpeaking = false,
  onPersonaChange,
}) => {
  const [activePersona, setActivePersona] = useState(INTERVIEWER_PERSONAS[0]);
  const [assetsReady, setAssetsReady] = useState(false);

  const canvasRef = useRef(null);
  const assetsRef = useRef(null);
  const eqBarRefs = useRef([]);

  const livePropsRef = useRef({
    interviewerState,
    candidateSpeaking,
    speechPaused,
    spokenText,
  });
  livePropsRef.current = {
    interviewerState,
    candidateSpeaking,
    speechPaused,
    spokenText,
  };

  const speechTrackRef = useRef({
    seq: -1,
    timeline: null,
    wordStartAt: 0,
    durationMs: 200,
    pauseAfterMs: 40,
    isQuestion: false,
    emphasis: 0,
    lastStressAt: 0,
  });

  useEffect(() => {
    if (!speechWordEvent || speechWordEvent.seq === speechTrackRef.current.seq) return;
    const now = performance.now();
    const word = speechWordEvent.word || '';
    const isQuestion = Boolean(speechWordEvent.isQuestion);
    const emphatic = isEmphaticWord(word, isQuestion);

    speechTrackRef.current = {
      seq: speechWordEvent.seq,
      timeline: buildWordVisemeTimeline(word),
      wordStartAt: speechWordEvent.timestamp || now,
      durationMs: Math.max(95, speechWordEvent.durationMs || 200),
      pauseAfterMs: speechWordEvent.pauseAfterMs || 40,
      isQuestion,
      emphasis: emphatic ? 1 : 0.25,
      lastStressAt: emphatic ? now : speechTrackRef.current.lastStressAt,
    };
  }, [speechWordEvent]);

  useEffect(() => {
    if (interviewerState !== 'SPEAKING') {
      speechTrackRef.current.timeline = null;
      speechTrackRef.current.emphasis = 0;
    }
  }, [interviewerState]);

  useEffect(() => {
    let cancelled = false;
    setAssetsReady(false);
    assetsRef.current = null;

    loadPersonaRigAssets(activePersona)
      .then((bundle) => {
        if (cancelled) return;
        assetsRef.current = bundle;
        setAssetsReady(true);
      })
      .catch(() => {
        if (!cancelled) setAssetsReady(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activePersona]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const updateSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(320, Math.round(parent.clientWidth * dpr));
      const h = Math.max(240, Math.round(parent.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', updateSize);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastFrameAt = performance.now();

    const rigState = {
      jawOpen: 0,
      wide: 0,
      round: 0,
      smile: 0.28,
      brow: 0.08,
      headTiltDeg: 0,
      shiftX: 0,
      shiftY: 0,
      zoom: 1.03,
      blinkValue: 0,
    };

    const blinkCtrl = {
      active: false,
      startAt: 0,
      nextAt: performance.now() + 2200,
      doubleQueued: false,
    };

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);

      const dtMs = Math.min(50, Math.max(4, now - lastFrameAt));
      lastFrameAt = now;
      const tSec = now * 0.001;

      const {
        interviewerState: state,
        candidateSpeaking: userSpeaking,
        speechPaused: isPaused,
        spokenText: curText,
      } = livePropsRef.current;

      if (!blinkCtrl.active && now >= blinkCtrl.nextAt) {
        blinkCtrl.active = true;
        blinkCtrl.startAt = now;
      }

      let targetBlink = 0;
      if (blinkCtrl.active) {
        const be = now - blinkCtrl.startAt;
        if (be < 55) {
          targetBlink = be / 55;
        } else if (be < 85) {
          targetBlink = 1;
        } else if (be < 170) {
          targetBlink = 1 - (be - 85) / 85;
        } else {
          blinkCtrl.active = false;
          targetBlink = 0;
          if (!blinkCtrl.doubleQueued && Math.random() < 0.14) {
            blinkCtrl.doubleQueued = true;
            blinkCtrl.nextAt = now + 180;
          } else {
            blinkCtrl.doubleQueued = false;
            const gapBase = state === 'THINKING' ? 2200 : state === 'SPEAKING' ? 2800 : 3400;
            blinkCtrl.nextAt = now + gapBase + Math.random() * 1900;
          }
        }
      }
      rigState.blinkValue = targetBlink;

      let tJaw = 0;
      let tWide = 0;
      let tRound = 0;
      let tSmile = 0.28;
      let tBrow = 0.05;
      let tTilt = 0;
      let tShiftX = 0;
      let tShiftY = Math.sin(tSec * 1.45) * 1.3;
      let tZoom = 1.03 + Math.sin(tSec * 1.1) * 0.004;

      if (state === 'SPEAKING') {
        const track = speechTrackRef.current;
        const textSuggestsQuestion = track.isQuestion || /\?\s*$/.test(curText);
        const warmGreeting = /\b(hello|hi|welcome|great|excellent|nice|pleasure|wonderful|good)\b/i.test(curText);

        let vis = { jawOpen: 0, wide: 0, round: 0, smileMod: 0 };
        if (!isPaused && track.timeline) {
          const elapsedWord = now - track.wordStartAt;
          if (elapsedWord <= track.durationMs * 1.05) {
            vis = sampleVisemeTimeline(track.timeline, elapsedWord / track.durationMs);
          } else {
            const restDecay = Math.max(0, 1 - (elapsedWord - track.durationMs * 1.05) / 140);
            vis = { jawOpen: 0.04 * restDecay, wide: 0.05 * restDecay, round: 0, smileMod: 0.1 };
          }
        }

        tJaw = vis.jawOpen;
        tWide = vis.wide;
        tRound = vis.round;

        const stressPulse = Math.max(0, 1 - (now - track.lastStressAt) / 480);
        const baseSmile = warmGreeting ? 0.42 : textSuggestsQuestion ? 0.22 : 0.24;
        tSmile = Math.max(0, Math.min(0.8, baseSmile + vis.smileMod * 0.55));
        tBrow =
          (textSuggestsQuestion ? 0.52 : 0.16) +
          stressPulse * 0.42 +
          Math.sin(tSec * 2.1) * 0.12;

        tTilt = Math.sin(tSec * 1.35) * 0.9 + Math.sin(tSec * 2.7) * 0.35 + (textSuggestsQuestion ? 0.65 : 0);
        tShiftX = Math.sin(tSec * 0.95) * 2.2;
        tShiftY = Math.sin(tSec * 1.75) * 1.5 + stressPulse * 2.2;
        tZoom = 1.045 + Math.sin(tSec * 1.3) * 0.005;
      } else if (state === 'LISTENING') {
        const nodPhase = Math.max(0, Math.sin(tSec * 2.4));
        tSmile = userSpeaking ? 0.64 : 0.48;
        tBrow = (userSpeaking ? 0.38 : 0.18) + Math.sin(tSec * 1.1) * 0.1;
        tTilt = Math.sin(tSec * 0.75) * 0.65 + (userSpeaking ? 0.85 : 0.35);
        tShiftX = Math.sin(tSec * 0.6) * 1.4;
        tShiftY = Math.sin(tSec * 1.3) * 1.2 + (userSpeaking ? Math.pow(nodPhase, 3) * 3.2 : 0);
        tZoom = userSpeaking ? 1.045 : 1.038;
      } else if (state === 'THINKING') {
        tSmile = 0.06;
        tBrow = -0.18 + Math.sin(tSec * 1.2) * 0.14;
        tTilt = -1.15 + Math.sin(tSec * 0.85) * 0.45;
        tShiftX = -2.0 + Math.sin(tSec * 0.7) * 1.1;
        tShiftY = Math.sin(tSec * 1.2) * 1.0;
        tZoom = 1.032;
      } else {
        tSmile = 0.3 + Math.sin(tSec * 0.5) * 0.05;
        tBrow = 0.08 + Math.sin(tSec * 0.65) * 0.06;
        tTilt = Math.sin(tSec * 0.55) * 0.4;
        tShiftX = Math.sin(tSec * 0.45) * 1.2;
        tShiftY = Math.sin(tSec * 1.25) * 1.4;
        tZoom = 1.03;
      }

      const jawTau = tJaw >= rigState.jawOpen ? 36 : 58;
      rigState.jawOpen = expSmooth(rigState.jawOpen, tJaw, dtMs, jawTau);
      rigState.wide = expSmooth(rigState.wide, tWide, dtMs, 52);
      rigState.round = expSmooth(rigState.round, tRound, dtMs, 52);
      rigState.smile = expSmooth(rigState.smile, tSmile, dtMs, 170);
      rigState.brow = expSmooth(rigState.brow, tBrow, dtMs, 145);
      rigState.headTiltDeg = expSmooth(rigState.headTiltDeg, tTilt, dtMs, 260);
      rigState.shiftX = expSmooth(rigState.shiftX, tShiftX, dtMs, 280);
      rigState.shiftY = expSmooth(rigState.shiftY, tShiftY, dtMs, 220);
      rigState.zoom = expSmooth(rigState.zoom, tZoom, dtMs, 320);

      const mouthEnergy = state === 'SPEAKING' && !isPaused ? Math.min(1, rigState.jawOpen * 1.05) : 0;
      const barWeights = [0.42, 0.78, 1.0, 0.88, 0.64, 0.92, 0.48];
      for (let i = 0; i < eqBarRefs.current.length; i++) {
        const el = eqBarRefs.current[i];
        if (!el) continue;
        const h =
          state === 'SPEAKING'
            ? 4 + Math.round(mouthEnergy * barWeights[i] * 18 + Math.abs(Math.sin(tSec * 9 + i)) * mouthEnergy * 4)
            : 4;
        el.style.height = `${h}px`;
      }

      const canvas = canvasRef.current;
      const assets = assetsRef.current;
      if (!canvas || !assets) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      drawRiggedPortraitFrame(ctx, canvas.width, canvas.height, assets, {
        jawOpen: rigState.jawOpen,
        wide: rigState.wide,
        round: rigState.round,
        smile: rigState.smile,
        brow: rigState.brow,
        blink: rigState.blinkValue,
        headTiltDeg: rigState.headTiltDeg,
        shiftX: rigState.shiftX,
        shiftY: rigState.shiftY,
        zoom: rigState.zoom,
      });
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleSelectPersona = (persona) => {
    setActivePersona(persona);
    if (onPersonaChange) onPersonaChange(persona);
  };

  const displayName = interviewerName || `${activePersona.name} — ${activePersona.role}`;
  const captionWords = spokenText ? spokenText.trim().split(/\s+/) : [];
  const activeVoiceWave = interviewerState === 'SPEAKING' && !speechPaused;

  return (
    <div className="relative w-full h-[360px] md:h-[400px] rounded-2xl overflow-hidden glass-panel border border-slate-300 dark:border-slate-700/80 shadow-2xl bg-slate-950 select-none">
      {!assetsReady && (
        <img
          src={activePersona.idleImage}
          alt={activePersona.name}
          className="absolute inset-0 w-full h-full object-cover object-[50%_22%]"
          draggable={false}
        />
      )}

      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full block transition-opacity duration-200 ${
          assetsReady ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div className="absolute top-3.5 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 shadow-lg pointer-events-auto">
          <span
            className={`w-2 h-2 rounded-full ${
              interviewerState === 'SPEAKING'
                ? 'bg-cyan-400 animate-ping'
                : interviewerState === 'LISTENING'
                ? 'bg-emerald-400 animate-pulse'
                : interviewerState === 'THINKING'
                ? 'bg-amber-400 animate-pulse'
                : 'bg-slate-400'
            }`}
          />
          <span className="text-[11px] font-bold tracking-wider uppercase text-white">
            LIVE
          </span>
          <span className="text-slate-400 text-[10px]">|</span>
          <span className="text-xs font-medium text-slate-200 truncate max-w-[160px] sm:max-w-[220px]">
            {displayName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-1.5 py-1 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 pointer-events-auto">
          {INTERVIEWER_PERSONAS.map((persona) => {
            const active = persona.id === activePersona.id;
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => handleSelectPersona(persona)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
                  active
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
                title={`Switch interviewer to ${persona.name}`}
              >
                <UserCheck className="w-3 h-3" />
                {persona.name.split(' ')[0]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent pointer-events-none z-10" />

      <div className="absolute bottom-3.5 left-4 right-4 z-20 flex flex-col gap-2 pointer-events-none">
        {interviewerState === 'SPEAKING' && spokenText && (
          <div className="px-3.5 py-2 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/10 shadow-lg max-h-[60px] overflow-hidden">
            <p className="text-xs sm:text-sm text-slate-200 leading-snug line-clamp-2">
              {captionWords.map((word, idx) => (
                <span
                  key={idx}
                  className={
                    idx === activeWordIndex
                      ? 'text-cyan-300 font-semibold transition-colors duration-75'
                      : idx < activeWordIndex
                      ? 'text-slate-100'
                      : 'text-slate-400'
                  }
                >
                  {word}{' '}
                </span>
              ))}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/15">
            {interviewerState === 'SPEAKING' ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-[11px] font-semibold text-cyan-300">
                  {speechPaused ? 'Pausing breath...' : `${activePersona.name.split(' ')[0]} speaking`}
                </span>
                <div className="flex items-center gap-0.5 ml-1 h-5">
                  {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
                    <span
                      key={idx}
                      ref={(el) => {
                        eqBarRefs.current[idx] = el;
                      }}
                      className={`w-[2.5px] rounded-full transition-[height] duration-75 ${
                        activeVoiceWave ? 'bg-cyan-400' : 'bg-cyan-400/50'
                      }`}
                      style={{ height: '4px' }}
                    />
                  ))}
                </div>
              </>
            ) : interviewerState === 'LISTENING' ? (
              <>
                <Mic
                  className={`w-3.5 h-3.5 ${
                    candidateSpeaking ? 'text-emerald-400 animate-pulse' : 'text-emerald-400'
                  }`}
                />
                <span className="text-[11px] font-semibold text-emerald-300">
                  {candidateSpeaking ? 'Hearing your answer...' : 'Listening attentively'}
                </span>
              </>
            ) : interviewerState === 'THINKING' ? (
              <>
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                <span className="text-[11px] font-semibold text-amber-300">
                  Evaluating response...
                </span>
              </>
            ) : (
              <span className="text-[11px] font-medium text-slate-300">
                Ready for your technical interview
              </span>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-2 text-[11px] font-medium text-slate-300 bg-slate-950/75 px-3 py-1 rounded-full border border-white/10">
            {activeVoiceLabel ? (
              <span>{activeVoiceLabel}</span>
            ) : (
              <span>HD Video &bull; Audio Synced</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveHumanInterviewer;
