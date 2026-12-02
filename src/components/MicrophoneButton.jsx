import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Send, Keyboard } from 'lucide-react';
import { playListenBeep, playPopSound } from '../utils/soundEffects';

export default function MicrophoneButton({ onVoiceSubmit, isProcessing = false }) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTextInputMode, setIsTextInputMode] = useState(false);
  const [customText, setCustomText] = useState('');
  
  const timerRef = useRef(null);
  const recognitionRef = useRef(null);
  const speechTextRef = useRef('');

  // 初始化 Web Speech Recognition
  useEffect(() => {
    const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognitionClass) {
      try {
        const recognition = new SpeechRecognitionClass();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'zh-CN';

        recognition.onresult = (event) => {
          let transcript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            transcript += event.results[i][0].transcript;
          }
          if (transcript) {
            speechTextRef.current = transcript;
          }
        };

        recognitionRef.current = recognition;
      } catch {
        // Fallback to text input
      }
    }
  }, []);

  const startRecording = () => {
    if (isProcessing) return;
    playListenBeep();
    setIsRecording(true);
    setRecordingSeconds(0);
    speechTextRef.current = '';

    timerRef.current = setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);

    if (recognitionRef.current) {
      try { recognitionRef.current.start(); } catch { /* ignore dup */ }
    }
  };

  const stopRecording = () => {
    if (!isRecording) return;
    setIsRecording(false);
    clearInterval(timerRef.current);
    playPopSound();

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
    }

    const finalSpeech = speechTextRef.current.trim();
    
    // ✅ 修复 bug：没有识别到语音时，不提交空内容，而是切换到打字模式让用户手动输入
    if (!finalSpeech) {
      setIsTextInputMode(true);
      return;
    }
    
    onVoiceSubmit(finalSpeech);
  };

  // 手动文本输入提交
  const handleCustomTextSubmit = (e) => {
    e.preventDefault();
    if (!customText.trim()) return;
    playPopSound();
    onVoiceSubmit(customText);
    setCustomText('');
    setIsTextInputMode(false);
  };

  return (
    <div className="ruanruan-mic-section">
      {/* 手动打字输入模式 */}
      {isTextInputMode ? (
        <div className="text-mode-container animate-fade-in">
          <div className="text-mode-top-bar">
            <button 
              type="button" 
              className="switch-back-voice-pill"
              onClick={() => {
                playPopSound();
                setIsTextInputMode(false);
              }}
            >
              <Mic size={13} />
              <span>切回按键</span>
            </button>
            <span className="text-mode-hint">说说刚才做了什么？走神了也没关系~</span>
          </div>

          <form className="custom-text-input-bar" onSubmit={handleCustomTextSubmit}>
            <input
              type="text"
              className="text-input-field"
              placeholder="写下刚才的碎碎念（允许走神放空）..."
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              autoFocus
            />
            <button type="submit" className="text-send-btn" disabled={!customText.trim() || isProcessing}>
              <Send size={16} />
            </button>
          </form>
        </div>
      ) : (
        <div className="mic-interactive-core">
          {/* 辅助操作栏：只保留打字复盘 */}
          <div className="mic-aux-toolbar">
            <button
              type="button"
              className="aux-btn text-mode-btn"
              onClick={() => {
                playPopSound();
                setIsTextInputMode(true);
              }}
            >
              <Keyboard size={14} />
              <span>打字复盘</span>
            </button>
          </div>

          {/* 核心大麦克风按钮 */}
          <div className="mic-main-button-wrap">
            {isRecording && (
              <div className="recording-wave-halo">
                <div className="wave-bar b-1"></div>
                <div className="wave-bar b-2"></div>
                <div className="wave-bar b-3"></div>
                <div className="wave-bar b-4"></div>
                <div className="wave-bar b-5"></div>
              </div>
            )}

            <button
              type="button"
              className={`ruanruan-mic-btn ${isRecording ? 'is-recording' : ''} ${isProcessing ? 'is-processing' : ''}`}
              onMouseDown={startRecording}
              onMouseUp={stopRecording}
              onTouchStart={(e) => { e.preventDefault(); startRecording(); }}
              onTouchEnd={(e) => { e.preventDefault(); stopRecording(); }}
              disabled={isProcessing}
            >
              <div className="mic-icon-inner">
                {isRecording ? <MicOff size={28} className="mic-icon pulse" /> : <Mic size={28} className="mic-icon" />}
              </div>
              <span className="mic-action-label">
                {isRecording 
                  ? `松开存档 (${recordingSeconds}s)` 
                  : isProcessing 
                  ? '软软思考中...' 
                  : '长按 呼唤软软'}
              </span>
            </button>
          </div>

          <div className="mic-hint-text">
            {isRecording ? '松开手指，软软即刻为你傲娇夸夸' : '按住说话 · 随时向软软倾诉刚才做了什么'}
          </div>
        </div>
      )}
    </div>
  );
}
