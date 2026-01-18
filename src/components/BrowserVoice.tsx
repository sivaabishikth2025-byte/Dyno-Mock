"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Mic, MicOff, Loader2, AlertCircle, Volume2 } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface BrowserVoiceProps {
  interviewId: string;
  onTranscript: (speaker: string, text: string) => void;
  onStatusChange: (status: "idle" | "listening" | "thinking" | "speaking") => void;
  onSendMessage: (message: string) => Promise<void>;
  lastAIResponse?: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

declare global {
  interface Window {
    SpeechRecognition: {
      new (): SpeechRecognition;
    };
    webkitSpeechRecognition: {
      new (): SpeechRecognition;
    };
  }
}

export function BrowserVoice({ 
  onTranscript, 
  onStatusChange,
  onSendMessage,
  lastAIResponse
}: BrowserVoiceProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [audioLevel, setAudioLevel] = useState(0);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number | null>(null);
  const isListeningRef = useRef(false);
  const lastAIResponseRef = useRef<string | undefined>(undefined);
  const lastFinalRef = useRef<{ text: string; time: number } | null>(null);

  // Keep refs in sync with state
  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  // Speak AI responses when they come in
  useEffect(() => {
    if (lastAIResponse && lastAIResponse !== lastAIResponseRef.current) {
      lastAIResponseRef.current = lastAIResponse;
      speak(lastAIResponse);
    }
  }, [lastAIResponse]);

  const startAudioVisualization = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);
      analyserRef.current.fftSize = 256;

      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);

      const updateLevel = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setAudioLevel(average / 255);
        animationRef.current = requestAnimationFrame(updateLevel);
      };

      updateLevel();
    } catch (err) {
      console.error("Failed to get audio stream:", err);
    }
  }, []);

  const stopAudioVisualization = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  // Initialize speech recognition
  useEffect(() => {
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognitionAPI) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = "";
      let interimTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      setInterimText(interimTranscript);

      if (finalTranscript) {
        setInterimText("");
        const text = finalTranscript.trim();
        const now = Date.now();
        const lastFinal = lastFinalRef.current;
        // De-dupe repeated finals fired back-to-back
        if (lastFinal && lastFinal.text === text && now - lastFinal.time < 1500) {
          return;
        }
        lastFinalRef.current = { text, time: now };
        onSendMessage(text);
        // Stop after a final transcript (push-to-talk)
        if (recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch (e) {
            console.error("Error stopping recognition after final:", e);
          }
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      // Handle permission denied
      if (event.error === "not-allowed") {
        console.error("Microphone permission denied");
        setPermissionDenied(true);
        setPermissionError("Microphone access denied. Please allow microphone access in your browser settings.");
        setIsListening(false);
        onStatusChange("idle");
        return;
      }
      
      // "no-speech" and "aborted" are normal - don't log them
      if (event.error !== "no-speech" && event.error !== "aborted") {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
        onStatusChange("idle");
      }
    };

    recognition.onend = () => {
      // Stop listening when recognition ends (push-to-talk)
      if (isListeningRef.current) {
        setIsListening(false);
        onStatusChange("idle");
        stopAudioVisualization();
      }
    };

    recognitionRef.current = recognition;
    synthRef.current = window.speechSynthesis;

    return () => {
      recognition.stop();
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, [onStatusChange, onSendMessage, stopAudioVisualization]);

  const speak = useCallback((text: string) => {
    if (!synthRef.current || !text) return;

    // Cancel any ongoing speech
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Confident, professional female voice settings
    utterance.rate = 0.95; // Slightly slower for a deliberate, confident pace
    utterance.pitch = 0.9; // Slightly lower pitch for a sophisticated tone
    utterance.volume = 1;

    // Prioritize premium female voices for a professional business woman sound
    const voices = synthRef.current.getVoices();
    
    // Priority list of female voices (best to fallback)
    const femaleVoiceNames = [
      "Google UK English Female",
      "Google US English Female", 
      "Microsoft Zira",
      "Microsoft Aria",
      "Samantha",
      "Karen",
      "Moira",
      "Tessa",
      "Fiona",
      "Victoria",
      "Serena",
      "Kate",
    ];
    
    // Find the best available female voice
    let selectedVoice = voices.find(v => 
      femaleVoiceNames.some(name => v.name.includes(name))
    );
    
    // Fallback: any English female voice
    if (!selectedVoice) {
      selectedVoice = voices.find(v => 
        v.lang.startsWith("en") && 
        (v.name.toLowerCase().includes("female") || 
         v.name.includes("Zira") ||
         v.name.includes("Samantha") ||
         v.name.includes("Karen"))
      );
    }
    
    // Final fallback: any English voice
    if (!selectedVoice) {
      selectedVoice = voices.find(v => v.lang.startsWith("en"));
    }
    
    if (selectedVoice) {
      utterance.voice = selectedVoice;
      console.log("Using voice:", selectedVoice.name);
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      onStatusChange("speaking");
      // Pause recognition while speaking to avoid feedback
      if (recognitionRef.current && isListeningRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // Ignore
        }
      }
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      // Resume recognition if it was active
      if (isListeningRef.current) {
        onStatusChange("listening");
        try {
          recognitionRef.current?.start();
        } catch (e) {
          // Ignore - may already be started
        }
      } else {
        onStatusChange("idle");
      }
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      if (isListeningRef.current) {
        onStatusChange("listening");
      } else {
        onStatusChange("idle");
      }
    };

    synthRef.current.speak(utterance);
  }, [onStatusChange]);

  const toggleListening = useCallback(async () => {
    if (!recognitionRef.current) {
      console.error("Speech recognition not initialized");
      setPermissionError("Voice recognition not available. Please use Chrome or Edge.");
      return;
    }

    if (isListening) {
      // Stop listening
      try {
        isListeningRef.current = false;
        recognitionRef.current.stop();
      } catch (e) {
        console.error("Error stopping recognition:", e);
      }
      setIsListening(false);
      setInterimText("");
      onStatusChange("idle");
      stopAudioVisualization();
    } else {
      // Start listening
      try {
        // Clear any previous permission error
        setPermissionError(null);
        setPermissionDenied(false);
        
        // Cancel any ongoing speech first
        if (synthRef.current) {
          synthRef.current.cancel();
          setIsSpeaking(false);
        }
        
        // Start speech recognition - it will request mic permission if needed
        recognitionRef.current.start();
        setIsListening(true);
        onStatusChange("listening");
        
        // Start audio visualization (this also requests mic permission)
        startAudioVisualization();
        
        console.log("Voice recognition started");
      } catch (err: unknown) {
        console.error("Failed to start recognition:", err);
        
        // Check if it's a permission error
        if (err instanceof Error) {
          if (err.name === "NotAllowedError" || err.message.includes("not-allowed")) {
            setPermissionDenied(true);
            setPermissionError("Microphone access denied. Please click the lock icon in your browser's address bar and allow microphone access.");
          } else if (err.message.includes("already started")) {
            // Recognition already running, that's fine
            setIsListening(true);
            onStatusChange("listening");
          } else {
            setPermissionError("Failed to start voice recognition: " + err.message);
          }
        } else {
          setPermissionError("Failed to start voice recognition. Please try again.");
        }
      }
    }
  }, [isListening, onStatusChange, startAudioVisualization, stopAudioVisualization]);

  if (!isSupported) {
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center">
          <AlertCircle className="w-7 h-7 text-amber-400" />
        </div>
        <p className="text-sm text-amber-400">Voice not supported</p>
        <p className="text-xs text-muted-foreground">Use Chrome or Edge for voice</p>
      </div>
    );
  }

  if (permissionDenied) {
    return (
      <div className="flex flex-col items-center gap-3 max-w-xs">
        <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center">
          <MicOff className="w-7 h-7 text-red-400" />
        </div>
        <p className="text-sm text-red-400 text-center">Microphone Access Denied</p>
        <p className="text-xs text-muted-foreground text-center">
          {permissionError || "Please allow microphone access in your browser settings."}
        </p>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            setPermissionDenied(false);
            setPermissionError(null);
          }}
          className="px-4 py-2 text-sm rounded-lg bg-violet-500/20 hover:bg-violet-500/30 text-violet-400 transition-colors"
        >
          Try Again
        </motion.button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={toggleListening}
          disabled={isSpeaking}
          className={cn(
            "w-16 h-16 rounded-full flex items-center justify-center transition-all relative z-10",
            isListening 
              ? "bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.5)]" 
              : isSpeaking
              ? "bg-violet-500 shadow-[0_0_30px_rgba(167,139,250,0.5)]"
              : "bg-gradient-to-br from-violet-500 to-cyan-500 shadow-[0_0_30px_rgba(167,139,250,0.3)]",
            isSpeaking && "cursor-not-allowed"
          )}
        >
          {isSpeaking ? (
            <Volume2 className="w-7 h-7 text-white animate-pulse" />
          ) : isListening ? (
            <MicOff className="w-7 h-7 text-white" />
          ) : (
            <Mic className="w-7 h-7 text-white" />
          )}
        </motion.button>
        
        {isListening && (
          <>
            <motion.div
              className="absolute inset-0 rounded-full border-2 border-red-400/50"
              animate={{
                scale: [1, 1.3 + audioLevel * 0.5],
                opacity: [0.8, 0],
              }}
              transition={{
                duration: 1,
                repeat: Infinity,
                ease: "easeOut",
              }}
            />
            <motion.div
              className="absolute inset-0 rounded-full border-2 border-red-400/30"
              animate={{
                scale: [1, 1.5 + audioLevel * 0.5],
                opacity: [0.6, 0],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeOut",
              }}
            />
          </>
        )}

        {isSpeaking && (
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-violet-400/50"
            animate={{
              scale: [1, 1.3],
              opacity: [0.8, 0],
            }}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        )}
      </div>
      
      <p className="text-xs text-muted-foreground">
        {isSpeaking ? "AI speaking..." : isListening ? "Listening... (click to stop)" : "Click to speak"}
      </p>

      {permissionError && !permissionDenied && (
        <p className="text-xs text-amber-400 text-center max-w-[200px]">{permissionError}</p>
      )}
      
      {interimText && (
        <motion.p
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm text-cyan-400 max-w-[200px] text-center truncate"
        >
          {interimText}
        </motion.p>
      )}
    </div>
  );
}
