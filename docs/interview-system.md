# Live Human AI Interviewer & Voice System

## Live Human Studio Rendering
- Photorealistic, multi-state human interviewer video stream with studio personas (`Sophia Vance`, `Marcus Chen`, `Elena Rostova`).
- Multi-expression facial frame engine (`idle`, `speaking`, `blink`) synced seamlessly to Web Speech synthesis word boundaries (`onboundary`), natural micro-breathing physics, attentive listening nods, and live closed-caption subtitles.
- State-driven reactivity loop (`IDLE`, `LISTENING`, `THINKING`, `SPEAKING`, `EVALUATING`) synchronized with live candidate webcam (`getUserMedia`) and real-time speech transcription.

## Audio & Lip Sync Pipeline
```
[ Microphone Input ] ---> [ Web Speech STT Recognition ]
                                      |
                                      v
                         [ Interview Agent + Scoring ]
                                      |
                                      v
[ Live Human Lip Sync & Captions ] <--- [ Web Speech Synthesis (TTS) ]
```
