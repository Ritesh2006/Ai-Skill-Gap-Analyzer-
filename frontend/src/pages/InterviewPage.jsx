import React, { useState, useEffect, useRef } from 'react';
import {
  Video,
  Mic,
  MicOff,
  Square,
  Play,
  Award,
  Volume2,
  VolumeX,
  CheckCircle,
  UserCheck,
  Camera,
  CameraOff,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  Loader2,
  Cpu,
} from 'lucide-react';
import { LiveHumanInterviewer } from '../components/interview/LiveHumanInterviewer';
import { INTERVIEWER_PERSONAS } from '../components/interview/facialRig';
import { useAuthStore } from '../store/useAuthStore';
import { useCareerStore } from '../store/useCareerStore';
import { api } from '../lib/api';

const SUGGESTED_ROLES = [
  'Machine Learning Engineer',
  'Full Stack Software Engineer',
  'Frontend Developer',
  'Backend Developer',
  'Data Scientist',
  'Cloud Architecture & DevOps',
  'Cybersecurity Specialist',
];

const EXPERIENCE_LEVELS = ['Entry-Level', 'Mid-Level', 'Senior / Lead'];

const INTERVIEW_FOCUSES = [
  'Mixed Technical & Behavioral',
  'Technical Deep Dive',
  'System Architecture',
  'Behavioral & Leadership',
];

const AI_ENGINES = [
  { id: 'auto', label: 'Auto (Llama 3 / Gemini)' },
  { id: 'llama3', label: 'Llama 3 Priority' },
  { id: 'gemini', label: 'Google Gemini API' },
];

// Parse speech text into exact character spans, question flags & calibrated baseline durations
const tokenizeSpeechWords = (text) => {
  const tokens = [];
  const regex = /\S+/g;
  let match;
  const sentenceQuestionMap = [];

  let clauseStart = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '?' || text[i] === '.' || text[i] === '!') {
      sentenceQuestionMap.push({ start: clauseStart, end: i, isQuestion: text[i] === '?' });
      clauseStart = i + 1;
    }
  }
  if (clauseStart < text.length) {
    sentenceQuestionMap.push({ start: clauseStart, end: text.length, isQuestion: false });
  }

  while ((match = regex.exec(text)) !== null) {
    const word = match[0];
    const startChar = match.index;
    const endChar = startChar + word.length;
    const cleanLen = word.replace(/[^a-zA-Z0-9]/g, '').length;
    const pauseAfterMs = /[.!?]$/.test(word) ? 340 : /[,;:]$/.test(word) ? 185 : 30;
    const durationMs = Math.max(125, Math.min(540, 85 + cleanLen * 48));
    const clause = sentenceQuestionMap.find((c) => startChar >= c.start && startChar <= c.end);
    tokens.push({
      word,
      startChar,
      endChar,
      cleanLen: Math.max(1, cleanLen),
      durationMs,
      pauseAfterMs,
      isQuestion: Boolean(clause?.isQuestion),
    });
  }
  return tokens;
};

const NOVELTY_VOICE_RE = /zarvox|bells|trinoids|albert|bad news|bahh|boing|bubbles|cellos|deranged|good news|hysterical|organ|whisper|wobble|junior|princess|ralph|superstar/i;

const selectBestInterviewerVoice = (voices, gender) => {
  if (!voices || voices.length === 0) return null;
  const englishVoices = voices.filter(
    (v) => v.lang && v.lang.toLowerCase().startsWith('en') && !NOVELTY_VOICE_RE.test(v.name)
  );
  const pool = englishVoices.length > 0 ? englishVoices : voices;

  const genderPattern =
    gender === 'FEMALE'
      ? /\b(samantha|ava|allison|victoria|karen|tessa|serena|moira|fiona|aria|jenny|zira|susan|kate|emily|female)\b/i
      : /\b(daniel|oliver|arthur|alex|aaron|fred|guy|ryan|david|reed|nathan|evan|lee|tom|male)\b/i;

  const scoreVoice = (v) => {
    let score = 0;
    if (v.localService) score += 100;
    if (/enhanced|premium|natural|neural|siri/i.test(v.name)) score += 30;
    if (genderPattern.test(v.name)) score += 25;
    if (/us|gb|au|ca/i.test(v.lang)) score += 5;
    return score;
  };

  return [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] || pool[0];
};

export const InterviewPage = () => {
  const { user } = useAuthStore();
  const { targetRole, careerDNA, profile, setLatestInterview } = useCareerStore();

  const candidateName = user?.full_name || profile?.full_name || 'Alex';
  const [selectedTrack, setSelectedTrack] = useState(targetRole || 'Machine Learning Engineer');
  const [experienceLevel, setExperienceLevel] = useState(profile?.experience_level || 'Mid-Level');
  const [interviewFocus, setInterviewFocus] = useState('Mixed Technical & Behavioral');
  const [selectedProvider, setSelectedProvider] = useState('auto');

  const [interviewStarted, setInterviewStarted] = useState(false);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [isEvaluatingAnswer, setIsEvaluatingAnswer] = useState(false);
  const [isFinalizingReport, setIsFinalizingReport] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [activeAiMeta, setActiveAiMeta] = useState(null);

  const [isMicOn, setIsMicOn] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);

  const [isVoiceAudioEnabled, setIsVoiceAudioEnabled] = useState(true);
  const [availableVoices, setAvailableVoices] = useState([]);

  const [avatarState, setAvatarState] = useState('IDLE');
  const [activePersona, setActivePersona] = useState(INTERVIEWER_PERSONAS[0]);
  const [spokenText, setSpokenText] = useState('');
  const [activeWordIndex, setActiveWordIndex] = useState(-1);
  const [speechWordEvent, setSpeechWordEvent] = useState(null);
  const [speechPaused, setSpeechPaused] = useState(false);
  const [activeVoiceLabel, setActiveVoiceLabel] = useState('');
  const [candidateSpeaking, setCandidateSpeaking] = useState(false);

  const [questionIndex, setQuestionIndex] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [transcript, setTranscript] = useState([]);
  const [candidateInput, setCandidateInput] = useState('');
  const [answersHistory, setAnswersHistory] = useState([]);

  const [showEvaluation, setShowEvaluation] = useState(false);
  const [evaluationReport, setEvaluationReport] = useState(null);

  // Real Web Camera Feed
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);

  // Speech Sync & Recognition Refs
  const recognitionRef = useRef(null);
  const isListeningRef = useRef(false);
  const isAiSpeakingRef = useRef(false);
  const activeUtteranceRef = useRef(null);
  const speechSessionIdRef = useRef(0);
  const wordSequenceRef = useRef(0);
  const speechTimersRef = useRef([]);
  const fallbackTimersRef = useRef([]);
  const keepAliveIntervalRef = useRef(null);
  const candidateSpeechTimerRef = useRef(null);
  const measuredMsPerCharRef = useRef(52);
  const previouslyAskedRef = useRef([]);

  // Scroll & Focus Refs
  const conversationSectionRef = useRef(null);
  const transcriptBottomRef = useRef(null);
  const inputRef = useRef(null);

  const clearFallbackTimers = () => {
    fallbackTimersRef.current.forEach((id) => clearTimeout(id));
    fallbackTimersRef.current = [];
  };

  const clearSpeechTimers = () => {
    speechTimersRef.current.forEach((id) => clearTimeout(id));
    speechTimersRef.current = [];
    clearFallbackTimers();
    if (keepAliveIntervalRef.current) {
      clearInterval(keepAliveIntervalRef.current);
      keepAliveIntervalRef.current = null;
    }
  };

  const cancelActiveSpeech = (resetState = true) => {
    speechSessionIdRef.current += 1;
    clearSpeechTimers();
    isAiSpeakingRef.current = false;
    setSpeechPaused(false);

    if (activeUtteranceRef.current) {
      activeUtteranceRef.current.onstart = null;
      activeUtteranceRef.current.onboundary = null;
      activeUtteranceRef.current.onpause = null;
      activeUtteranceRef.current.onresume = null;
      activeUtteranceRef.current.onend = null;
      activeUtteranceRef.current.onerror = null;
      activeUtteranceRef.current = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (resetState) {
      setSpokenText('');
      setActiveWordIndex(-1);
      setSpeechWordEvent(null);
    }
  };

  useEffect(() => {
    if (interviewStarted && conversationSectionRef.current) {
      setTimeout(() => {
        conversationSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        inputRef.current?.focus();
      }, 150);
    }
  }, [interviewStarted]);

  useEffect(() => {
    transcriptBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const v = window.speechSynthesis.getVoices();
      if (v && v.length > 0) setAvailableVoices(v);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      cancelActiveSpeech(true);
    };
  }, []);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        if (isAiSpeakingRef.current) return;

        setCandidateSpeaking(true);
        if (candidateSpeechTimerRef.current) clearTimeout(candidateSpeechTimerRef.current);
        candidateSpeechTimerRef.current = setTimeout(() => setCandidateSpeaking(false), 950);

        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setCandidateInput((prev) => {
            const trimmed = prev.trim();
            return trimmed ? `${trimmed} ${finalTranscript}` : finalTranscript;
          });
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          isListeningRef.current = false;
          setIsListening(false);
          setIsMicOn(false);
        }
      };

      recognition.onend = () => {
        if (isListeningRef.current) {
          try { recognition.start(); } catch {}
        }
      };

      recognitionRef.current = recognition;
    } catch {
      setSpeechSupported(false);
    }

    return () => {
      if (candidateSpeechTimerRef.current) clearTimeout(candidateSpeechTimerRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
    };
  }, []);

  const toggleCamera = async () => {
    if (isCameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) videoRef.current.srcObject = null;
      setIsCameraActive(false);
      setCameraError(null);
    } else {
      setCameraError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setIsCameraActive(true);
      } catch {
        setCameraError('Camera access unavailable. Using candidate avatar.');
        setIsCameraActive(false);
      }
    }
  };

  const toggleMicrophone = () => {
    if (!speechSupported) {
      setIsMicOn(!isMicOn);
      return;
    }

    if (isListening) {
      isListeningRef.current = false;
      try { recognitionRef.current?.stop(); } catch {}
      setIsListening(false);
      setIsMicOn(false);
      setCandidateSpeaking(false);
    } else {
      try {
        isListeningRef.current = true;
        recognitionRef.current?.start();
        setIsListening(true);
        setIsMicOn(true);
      } catch {
        isListeningRef.current = false;
        setIsMicOn(!isMicOn);
      }
    }
  };

  const startWordTimelineFallback = (tokens, sessionId, startIndex = 0, finishOnEnd = false, onFinished) => {
    clearFallbackTimers();
    let elapsed = 0;
    const msPerChar = measuredMsPerCharRef.current || 52;

    for (let idx = startIndex; idx < tokens.length; idx++) {
      const tok = tokens[idx];
      const adaptiveDur = Math.max(115, Math.min(580, 65 + tok.cleanLen * msPerChar));
      const timerId = setTimeout(() => {
        if (speechSessionIdRef.current !== sessionId) return;
        wordSequenceRef.current += 1;
        setActiveWordIndex(idx);
        setSpeechWordEvent({
          seq: wordSequenceRef.current,
          word: tok.word,
          durationMs: adaptiveDur,
          pauseAfterMs: tok.pauseAfterMs,
          isQuestion: tok.isQuestion,
          timestamp: performance.now(),
        });
      }, elapsed);
      fallbackTimersRef.current.push(timerId);
      elapsed += adaptiveDur + tok.pauseAfterMs;
    }

    if (finishOnEnd) {
      const endTimer = setTimeout(() => {
        if (speechSessionIdRef.current !== sessionId) return;
        clearSpeechTimers();
        isAiSpeakingRef.current = false;
        setSpeechPaused(false);
        setActiveWordIndex(-1);
        setSpeechWordEvent(null);
        setAvatarState('LISTENING');
        onFinished?.();
      }, elapsed + 220);
      fallbackTimersRef.current.push(endTimer);
    }
  };

  const speakInterviewerText = (text, personaOverride = activePersona, onFinished) => {
    cancelActiveSpeech(false);

    const sessionId = speechSessionIdRef.current;
    const tokens = tokenizeSpeechWords(text);

    setSpokenText(text);
    setActiveWordIndex(-1);
    setSpeechWordEvent(null);
    setSpeechPaused(false);

    if (!('speechSynthesis' in window) || !isVoiceAudioEnabled) {
      setActiveVoiceLabel('Muted Caption Sync');
      setAvatarState('SPEAKING');
      startWordTimelineFallback(tokens, sessionId, 0, true, onFinished);
      return;
    }

    const startDelayTimer = setTimeout(() => {
      if (speechSessionIdRef.current !== sessionId) return;

      const utterance = new SpeechSynthesisUtterance(text);
      activeUtteranceRef.current = utterance;

      const voices = availableVoices.length > 0 ? availableVoices : window.speechSynthesis.getVoices();
      const chosenVoice = selectBestInterviewerVoice(voices, personaOverride.gender);
      const isLocalVoice = chosenVoice ? Boolean(chosenVoice.localService) : true;

      if (chosenVoice) {
        utterance.voice = chosenVoice;
        const shortName = chosenVoice.name.replace(/\s*\(.*?\)/g, '').trim();
        setActiveVoiceLabel(`${shortName} · ${isLocalVoice ? 'HD Local Sync' : 'Cloud Sync'}`);
      } else {
        setActiveVoiceLabel('System Voice');
      }

      utterance.pitch = personaOverride.gender === 'FEMALE' ? 1.04 : 0.94;
      utterance.rate = 0.98;

      let realBoundaryFired = false;
      let fallbackStartTimerId = null;
      let lastBoundaryAt = 0;
      let lastCharCount = 4;

      const completeSpeech = () => {
        if (speechSessionIdRef.current !== sessionId) return;
        clearSpeechTimers();
        if (fallbackStartTimerId) clearTimeout(fallbackStartTimerId);
        activeUtteranceRef.current = null;
        setSpeechPaused(false);
        setActiveWordIndex(-1);
        setSpeechWordEvent(null);
        setAvatarState('LISTENING');

        setTimeout(() => {
          if (speechSessionIdRef.current === sessionId) {
            isAiSpeakingRef.current = false;
          }
        }, 250);

        onFinished?.();
      };

      utterance.onstart = () => {
        if (speechSessionIdRef.current !== sessionId) return;
        isAiSpeakingRef.current = true;
        setSpeechPaused(false);
        setAvatarState('SPEAKING');

        keepAliveIntervalRef.current = setInterval(() => {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        }, 2500);

        const waitMs = isLocalVoice ? 220 : 480;
        fallbackStartTimerId = setTimeout(() => {
          if (speechSessionIdRef.current === sessionId && !realBoundaryFired && tokens.length > 0) {
            startWordTimelineFallback(tokens, sessionId, 0, false);
          }
        }, waitMs);
        fallbackTimersRef.current.push(fallbackStartTimerId);
      };

      utterance.onpause = () => {
        if (speechSessionIdRef.current === sessionId) setSpeechPaused(true);
      };

      utterance.onresume = () => {
        if (speechSessionIdRef.current === sessionId) setSpeechPaused(false);
      };

      utterance.onboundary = (event) => {
        if (speechSessionIdRef.current !== sessionId) return;
        if (typeof event.charIndex !== 'number') return;

        const now = performance.now();

        if (!realBoundaryFired) {
          realBoundaryFired = true;
          clearFallbackTimers();
        } else if (lastBoundaryAt > 0) {
          const dt = now - lastBoundaryAt;
          if (dt > 65 && dt < 900) {
            const sampleRate = dt / Math.max(2, lastCharCount + 1);
            measuredMsPerCharRef.current = Math.max(
              34,
              Math.min(92, measuredMsPerCharRef.current * 0.62 + sampleRate * 0.38)
            );
          }
        }

        let matchIdx = tokens.findIndex(
          (t) => event.charIndex >= t.startChar && event.charIndex < t.endChar
        );
        if (matchIdx === -1) {
          matchIdx = tokens.findIndex((t) => t.startChar >= event.charIndex);
        }
        if (matchIdx !== -1) {
          const tok = tokens[matchIdx];
          lastBoundaryAt = now;
          lastCharCount = tok.cleanLen;

          const nextTok = tokens[matchIdx + 1];
          const maxSpanUntilNext = nextTok ? Math.max(120, 62 + tok.cleanLen * measuredMsPerCharRef.current) : tok.durationMs;
          const calibratedDuration = Math.max(95, Math.min(620, Math.round(maxSpanUntilNext)));

          wordSequenceRef.current += 1;
          setActiveWordIndex(matchIdx);
          setSpeechWordEvent({
            seq: wordSequenceRef.current,
            word: tok.word,
            durationMs: calibratedDuration,
            pauseAfterMs: tok.pauseAfterMs,
            isQuestion: tok.isQuestion,
            timestamp: now,
          });
        }
      };

      utterance.onend = completeSpeech;
      utterance.onerror = completeSpeech;

      const totalEstimatedMs = tokens.reduce((sum, t) => sum + t.durationMs + t.pauseAfterMs, 0);
      const safetyTimer = setTimeout(() => {
        if (speechSessionIdRef.current === sessionId && isAiSpeakingRef.current) {
          completeSpeech();
        }
      }, Math.max(4500, totalEstimatedMs + 2800));
      speechTimersRef.current.push(safetyTimer);

      window.speechSynthesis.speak(utterance);
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }, 45);

    speechTimersRef.current.push(startDelayTimer);
  };

  // Start Live Session: fetch REAL interview questions directly from Llama 3 / Google Gemini API
  const handleStartInterview = async () => {
    const role = selectedTrack.trim() || 'Software Engineer';
    setGenerationError('');
    setIsGeneratingQuestions(true);
    setAvatarState('THINKING');

    try {
      const res = await api.generateInterviewQuestions({
        target_role: role,
        experience_level: experienceLevel,
        interview_focus: interviewFocus,
        num_questions: 5,
        persona_name: activePersona.name,
        user_skills: profile?.skills || careerDNA?.strengths || [],
        exclude_questions: previouslyAskedRef.current,
        preferred_provider: selectedProvider,
      });

      const generated = res?.questions || [];
      if (generated.length === 0) {
        throw new Error('No interview questions were returned by the AI engine.');
      }

      previouslyAskedRef.current = [
        ...previouslyAskedRef.current.slice(-10),
        ...generated.map((q) => q.text),
      ];

      setQuestions(generated);
      setActiveAiMeta({ provider: res.ai_provider, model: res.model });
      setInterviewStarted(true);
      setQuestionIndex(0);
      setAnswersHistory([]);
      setShowEvaluation(false);
      setEvaluationReport(null);

      const firstSpeech = `Hello ${candidateName}! I'm ${activePersona.name}, interviewing you today for the ${role} position. Let's jump right in: ${generated[0].text}`;
      setTranscript([`${activePersona.name}: "${firstSpeech}"`]);
      speakInterviewerText(firstSpeech, activePersona);
    } catch (err) {
      setGenerationError(err.message || 'Unable to generate real questions from Llama 3 / Gemini API.');
      setAvatarState('IDLE');
      setInterviewStarted(false);
    } finally {
      setIsGeneratingQuestions(false);
    }
  };

  const finalizeInterviewEvaluation = async (records) => {
    cancelActiveSpeech(true);
    if (!records || records.length === 0) {
      setInterviewStarted(false);
      setAvatarState('IDLE');
      return;
    }

    setIsFinalizingReport(true);
    setAvatarState('THINKING');

    try {
      const payload = {
        target_role: selectedTrack,
        experience_level: experienceLevel,
        persona_name: activePersona.name,
        preferred_provider: selectedProvider,
        questions: records.map((r) => ({
          id: r.questionId,
          text: r.question,
          type: r.type || 'Technical',
          topic: r.topic || selectedTrack,
          candidate_answer: r.answer,
          evaluation_score: r.score,
          feedback: r.feedback,
        })),
      };

      const savedReport = await api.createInterview(payload);
      if (savedReport) {
        setLatestInterview(savedReport);
        setEvaluationReport(savedReport);
        setShowEvaluation(true);
      }
    } catch (err) {
      setGenerationError(err.message || 'Failed to synthesize live session evaluation.');
    } finally {
      setIsFinalizingReport(false);
      setAvatarState('IDLE');
    }
  };

  const handleAnswerSubmit = async (e, overrideText = null) => {
    if (e) e.preventDefault();
    if (isEvaluatingAnswer || isFinalizingReport) return;

    const rawText = overrideText !== null ? overrideText : candidateInput;
    if (!rawText.trim() && !isMicOn) return;

    const userText = rawText.trim() || 'Question skipped by candidate.';
    const currentQ = questions[questionIndex];
    if (!currentQ) return;

    setCandidateInput('');
    setTranscript((prev) => [...prev, `You: "${userText}"`]);
    setIsEvaluatingAnswer(true);
    setAvatarState('THINKING');

    const hasNext = questionIndex + 1 < questions.length;
    const nextQ = hasNext ? questions[questionIndex + 1] : null;

    try {
      const evalRes = await api.evaluateInterviewAnswer({
        target_role: selectedTrack,
        experience_level: experienceLevel,
        persona_name: activePersona.name,
        question_text: currentQ.text,
        candidate_answer: userText,
        next_question_text: nextQ ? nextQ.text : null,
        preferred_provider: selectedProvider,
      });

      const newRecord = {
        questionId: currentQ.id || questionIndex + 1,
        question: currentQ.text,
        type: currentQ.type || 'Technical',
        topic: currentQ.topic || selectedTrack,
        answer: userText,
        score: evalRes.score,
        feedback: evalRes.feedback,
        improvementTip: evalRes.improvement_tip,
        aiProvider: evalRes.ai_provider,
      };

      const updatedHistory = [...answersHistory, newRecord];
      setAnswersHistory(updatedHistory);

      if (hasNext) {
        const nextIdx = questionIndex + 1;
        setQuestionIndex(nextIdx);

        // Ensure spoken turn clearly asks the next generated question aloud
        let spokenTurn = (evalRes.interviewer_reply || '').trim();
        const nextFrag = nextQ.text.slice(0, 28).toLowerCase();
        if (!spokenTurn.toLowerCase().includes(nextFrag)) {
          spokenTurn = spokenTurn
            ? `${spokenTurn} Question ${nextIdx + 1}: ${nextQ.text}`
            : `Question ${nextIdx + 1}: ${nextQ.text}`;
        }

        setTranscript((prev) => [...prev, `${activePersona.name}: "${spokenTurn}"`]);
        speakInterviewerText(spokenTurn, activePersona);
      } else {
        const closingLine =
          (evalRes.interviewer_reply || '').trim() ||
          `Thank you, ${candidateName}. That concludes our live interview—compiling your AI evaluation report now.`;
        setTranscript((prev) => [...prev, `${activePersona.name}: "${closingLine}"`]);
        speakInterviewerText(closingLine, activePersona, () => {
          finalizeInterviewEvaluation(updatedHistory);
        });
      }
    } catch (err) {
      setGenerationError(err.message || 'Live AI answer evaluation failed. Please retry.');
      setAvatarState('LISTENING');
    } finally {
      setIsEvaluatingAnswer(false);
    }
  };

  const handleSkipQuestion = () => {
    handleAnswerSubmit(null, 'Candidate chose to skip this question.');
  };

  const handleResetSession = () => {
    cancelActiveSpeech(true);
    isListeningRef.current = false;
    if (isListening && recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      setIsListening(false);
      setIsMicOn(false);
    }
    setCandidateSpeaking(false);
    setInterviewStarted(false);
    setQuestionIndex(0);
    setQuestions([]);
    setTranscript([]);
    setCandidateInput('');
    setAnswersHistory([]);
    setShowEvaluation(false);
    setEvaluationReport(null);
    setGenerationError('');
    setAvatarState('IDLE');
  };

  useEffect(() => {
    return () => {
      cancelActiveSpeech(true);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const currentQuestion = questions[questionIndex];

  return (
    <div className="space-y-6 transition-colors pb-16">
      {/* Top Header & Live AI Interview Configurator */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center space-x-3">
              <Video className="w-6 h-6 text-purple-600 dark:text-cyan-400" />
              <span>AI Live Interview Studio</span>
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Real-time interview questions and adaptive grading synthesized live by{' '}
              <strong className="text-purple-600 dark:text-cyan-400">Llama 3 &amp; Google Gemini API</strong>—zero scripted question banks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeAiMeta && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <Cpu className="w-3.5 h-3.5" />
                <span>
                  {activeAiMeta.provider}
                  {activeAiMeta.model ? ` · ${activeAiMeta.model}` : ''}
                </span>
              </div>
            )}

            <button
              onClick={() => {
                if (isVoiceAudioEnabled) {
                  cancelActiveSpeech(true);
                  setAvatarState(interviewStarted ? 'LISTENING' : 'IDLE');
                }
                setIsVoiceAudioEnabled(!isVoiceAudioEnabled);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center space-x-1.5 shadow-sm ${
                isVoiceAudioEnabled
                  ? 'bg-purple-100 dark:bg-purple-950/60 border-purple-300 dark:border-purple-500/40 text-purple-700 dark:text-purple-300'
                  : 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              {isVoiceAudioEnabled ? <Volume2 className="w-4 h-4 text-purple-600 dark:text-purple-400" /> : <VolumeX className="w-4 h-4" />}
              <span>{isVoiceAudioEnabled ? 'Voice Active' : 'Voice Muted'}</span>
            </button>

            {!interviewStarted ? (
              <button
                onClick={handleStartInterview}
                disabled={isGeneratingQuestions || !selectedTrack.trim()}
                className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 disabled:opacity-60 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-lg shadow-purple-600/25 flex items-center space-x-2 transition-all transform hover:-translate-y-0.5"
              >
                {isGeneratingQuestions ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating Live Questions...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Live Interview</span>
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={() => finalizeInterviewEvaluation(answersHistory)}
                disabled={isFinalizingReport}
                className="bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-md flex items-center space-x-2 transition-all"
              >
                {isFinalizingReport ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Square className="w-3.5 h-3.5 fill-current" />}
                <span>{isFinalizingReport ? 'Generating Report...' : 'End & Generate Report'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Pre-Interview Dynamic Prompt Controls */}
        {!interviewStarted && (
          <div className="glass-panel p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-slate-600 dark:text-slate-400 block">Target Role (Any Custom Role)</label>
              <input
                list="interview-role-suggestions"
                value={selectedTrack}
                onChange={(e) => setSelectedTrack(e.target.value)}
                placeholder="e.g. Senior Distributed Systems Engineer"
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl px-3 py-2 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              />
              <datalist id="interview-role-suggestions">
                {SUGGESTED_ROLES.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-600 dark:text-slate-400 block">Seniority Level</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl px-3 py-2 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-600 dark:text-slate-400 block">Interview Round Focus</label>
              <select
                value={interviewFocus}
                onChange={(e) => setInterviewFocus(e.target.value)}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl px-3 py-2 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              >
                {INTERVIEW_FOCUSES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-600 dark:text-slate-400 block">Question Engine (AI Model)</label>
              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl px-3 py-2 font-bold text-purple-700 dark:text-cyan-300 focus:outline-none focus:border-purple-500"
              >
                {AI_ENGINES.map((eng) => (
                  <option key={eng.id} value={eng.id}>{eng.label}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {generationError && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{generationError}</span>
            </div>
            <button
              onClick={handleStartInterview}
              className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px] shrink-0 hover:bg-rose-500"
            >
              Retry Live AI
            </button>
          </div>
        )}
      </div>

      {/* Main Studio Grid: Live Human Interviewer vs Candidate Stream */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <LiveHumanInterviewer
          interviewerState={avatarState}
          interviewerName={`${activePersona.name} — ${activePersona.role}`}
          spokenText={spokenText}
          activeWordIndex={activeWordIndex}
          speechWordEvent={speechWordEvent}
          speechPaused={speechPaused}
          activeVoiceLabel={activeVoiceLabel}
          candidateSpeaking={candidateSpeaking}
          onPersonaChange={(p) => {
            cancelActiveSpeech(true);
            setAvatarState(interviewStarted ? 'LISTENING' : 'IDLE');
            setActivePersona(p);
          }}
        />

        {/* Right Card: Candidate Live HD Camera Stream & Controls */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between h-[360px] md:h-[400px] relative overflow-hidden bg-slate-100/90 dark:bg-slate-950/90 shadow-xl">
          <div className="absolute top-4 left-4 z-20 flex items-center space-x-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 shadow-sm text-xs">
            <div className={`w-2.5 h-2.5 rounded-full ${isCameraActive ? 'bg-emerald-500 animate-ping' : 'bg-rose-500'}`} />
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {isCameraActive ? 'Live Candidate HD Camera' : 'Candidate Audio Studio'}
            </span>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center relative w-full h-full overflow-hidden rounded-xl">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`absolute inset-0 w-full h-full object-cover rounded-xl transition-opacity duration-300 ${
                isCameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />

            {isCameraActive && (
              <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-10 border border-cyan-500/20 rounded-xl">
                <div className="flex justify-end">
                  <span className="text-[10px] font-mono font-bold bg-slate-900/80 text-cyan-400 px-2 py-0.5 rounded border border-cyan-500/30">
                    REC • 1080p
                  </span>
                </div>
                <div className="flex justify-between items-end text-[10px] font-mono text-slate-300 bg-slate-900/70 p-1.5 rounded">
                  <span>{candidateName}</span>
                  <span className="text-emerald-400">FPS: 60 | Signal 100%</span>
                </div>
              </div>
            )}

            {!isCameraActive && (
              <div className="flex flex-col items-center justify-center space-y-3 text-center z-10">
                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-purple-600 via-indigo-600 to-cyan-500 p-1 shadow-2xl">
                  <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-3xl font-extrabold text-white">
                    {candidateName.slice(0, 2).toUpperCase()}
                  </div>
                </div>
                <div>
                  <div className="text-base font-extrabold text-slate-900 dark:text-white">{candidateName}</div>
                  <div className="text-xs text-purple-600 dark:text-cyan-400 font-bold mt-0.5">
                    Target Role: {selectedTrack} ({experienceLevel})
                  </div>
                </div>

                {cameraError && (
                  <div className="text-[11px] text-amber-500 dark:text-amber-400 max-w-xs">
                    {cameraError}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 z-20">
            <div className="flex items-center space-x-2">
              <button
                onClick={toggleCamera}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center space-x-1.5 transition-all shadow-sm ${
                  isCameraActive
                    ? 'bg-cyan-100 dark:bg-cyan-950/60 border-cyan-400 text-cyan-700 dark:text-cyan-300'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-purple-400'
                }`}
              >
                {isCameraActive ? <Camera className="w-4 h-4 text-cyan-500" /> : <CameraOff className="w-4 h-4" />}
                <span>{isCameraActive ? 'Camera Active' : 'Enable Camera'}</span>
              </button>

              <button
                onClick={toggleMicrophone}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center space-x-1.5 transition-all shadow-sm ${
                  isMicOn || isListening
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-300 shadow-emerald-500/20'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-purple-400'
                }`}
              >
                {isMicOn || isListening ? (
                  <>
                    <Mic className="w-4 h-4 text-emerald-500 animate-pulse" />
                    <span>Mic Listening</span>
                  </>
                ) : (
                  <>
                    <MicOff className="w-4 h-4" />
                    <span>Unmute Mic</span>
                  </>
                )}
              </button>
            </div>

            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              Interviewer: <strong className="text-purple-600 dark:text-cyan-400">{activePersona.name}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Live Conversation Transcript & Response Submission Panel */}
      {interviewStarted && questions.length > 0 && (
        <div ref={conversationSectionRef} className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white/90 dark:bg-slate-900/90 shadow-xl scroll-mt-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center space-x-2 flex-wrap">
              <UserCheck className="w-5 h-5 text-purple-600 dark:text-cyan-400" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Live AI Conversation &amp; Answer Feed
              </h3>
              {currentQuestion?.topic && (
                <span className="px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/30 text-[10px] font-bold text-purple-600 dark:text-cyan-300">
                  {currentQuestion.type} · {currentQuestion.topic}
                </span>
              )}
            </div>
            <div className="flex items-center space-x-3 text-xs">
              <span className="font-mono text-purple-600 dark:text-cyan-400 font-extrabold">
                Question {questionIndex + 1} of {questions.length}
              </span>
              <div className="w-24 bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-purple-600 to-cyan-400 h-full transition-all duration-300"
                  style={{ width: `${Math.round(((questionIndex + 1) / questions.length) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto space-y-2.5 pr-2 text-xs scroll-smooth">
            {transcript.map((line, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border transition-all ${
                  line.startsWith(activePersona.name)
                    ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-500/30 text-purple-950 dark:text-purple-200 font-medium'
                    : 'bg-slate-100 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                }`}
              >
                {line}
              </div>
            ))}
            <div ref={transcriptBottomRef} />
          </div>

          {isListening && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center space-x-2 animate-pulse">
              <Mic className="w-4 h-4 text-emerald-500" />
              <span>Voice recognition active — speak into your microphone to transcribe answer in real time.</span>
            </div>
          )}

          <form onSubmit={(e) => handleAnswerSubmit(e)} className="space-y-3 pt-1">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5">
              <textarea
                ref={inputRef}
                value={candidateInput}
                onChange={(e) => setCandidateInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAnswerSubmit();
                  }
                }}
                disabled={isEvaluatingAnswer || isFinalizingReport}
                rows={2}
                placeholder="Type or speak your answer here (Press Enter to submit, Shift+Enter for new line)..."
                className="flex-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl px-4 py-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 dark:focus:border-cyan-400 transition-colors shadow-sm resize-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isEvaluatingAnswer || isFinalizingReport}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 dark:from-cyan-500 dark:to-purple-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-60 text-white dark:text-slate-950 font-extrabold px-6 py-3 rounded-xl text-xs shadow-md transition-all shrink-0 h-[48px] flex items-center justify-center space-x-1.5"
              >
                {isEvaluatingAnswer ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Evaluating...</span>
                  </>
                ) : (
                  <span>Submit Answer</span>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <button
                type="button"
                disabled={isEvaluatingAnswer || isFinalizingReport}
                onClick={handleSkipQuestion}
                className="hover:text-purple-600 dark:hover:text-cyan-400 font-semibold underline disabled:opacity-50"
              >
                Skip this question
              </button>
              <span>{candidateInput.length} characters entered</span>
            </div>
          </form>
        </div>
      )}

      {/* Real AI Evaluation Report Modal */}
      {showEvaluation && evaluationReport && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="w-full max-w-2xl glass-panel p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-6 max-h-[88vh] overflow-y-auto bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xl my-auto">
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center space-x-3 text-emerald-600 dark:text-emerald-400">
                <Award className="w-7 h-7" />
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Live AI Interview Evaluation</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Track: {evaluationReport.target_role} • {activePersona.name}
                    {evaluationReport.ai_provider ? ` • Scored by ${evaluationReport.ai_provider}` : ''}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowEvaluation(false)}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white text-sm font-bold bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg transition-colors"
              >
                ✕ Close
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="glass-card p-4 rounded-2xl text-center border border-purple-300 dark:border-purple-800/60 bg-purple-50/50 dark:bg-purple-950/30">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase">Overall Readiness</div>
                <div className="text-3xl font-black text-purple-600 dark:text-purple-400 mt-1">{Math.round(evaluationReport.overall_score)}%</div>
              </div>
              <div className="glass-card p-4 rounded-2xl text-center border border-cyan-300 dark:border-cyan-800/60 bg-cyan-50/50 dark:bg-cyan-950/30">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase">Technical Depth</div>
                <div className="text-3xl font-black text-cyan-600 dark:text-cyan-400 mt-1">{Math.round(evaluationReport.technical_score)}%</div>
              </div>
              <div className="glass-card p-4 rounded-2xl text-center border border-emerald-300 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/30">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase">Communication</div>
                <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{Math.round(evaluationReport.communication_score)}%</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <div className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center space-x-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-500" />
                  <span>Observed Strengths</span>
                </div>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                  {(evaluationReport.strengths || []).map((st, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{st}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <div className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center space-x-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  <span>Areas to Strengthen</span>
                </div>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                  {(evaluationReport.weaknesses || []).map((wk, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5" />
                      <span>{wk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {(evaluationReport.questions || []).length > 0 && (
              <div className="space-y-3 pt-2">
                <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                  Answered Questions Breakdown
                </div>
                <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                  {evaluationReport.questions.map((item, i) => (
                    <div key={i} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs space-y-1">
                      <div className="font-bold text-slate-900 dark:text-white">Q{item.id}: {item.text}</div>
                      <div className="text-slate-600 dark:text-slate-400 italic">"{item.candidate_answer}"</div>
                      <div className="text-[11px] text-emerald-600 dark:text-cyan-400 font-semibold flex items-center space-x-1">
                        <CheckCircle className="w-3 h-3 shrink-0" />
                        <span>Score: {Math.round(item.evaluation_score || 0)}% — {item.feedback}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={handleResetSession}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center space-x-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Generate New Session</span>
              </button>

              <button
                onClick={() => setShowEvaluation(false)}
                className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
