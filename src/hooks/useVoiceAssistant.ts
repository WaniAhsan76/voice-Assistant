import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

const STORAGE_KEY = 'voice-assistant-history';
const COOLDOWN_DURATION = 1000;
const WAKE_WORD = 'baby';
const STOP_PHRASE = 'baby stop';

export const useVoiceAssistant = (
  language: string, 
  onCameraAction?: (action: string) => void,
  continuousListening: boolean = false,
  onGeneratePPT?: (topic: string) => void,
  onGenerateImage?: (description: string) => void,
  pwdModeActive: boolean = false
) => {
  const [messages, setMessages] = useState<Message[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  });
  const [isAwake, setIsAwake] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCooldown, setIsCooldown] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [isPassiveListening, setIsPassiveListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [synthesis] = useState(() => window.speechSynthesis);
  const isProcessingRef = useRef(false);
  const lastRequestRef = useRef<string>('');
  const cooldownUntilRef = useRef<number>(0);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAwakeRef = useRef(false);
  const recognitionInstanceRef = useRef<any>(null);
  const restartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voicesLoadedRef = useRef(false);
  const isAbortingRef = useRef(false);
  const isSpeakingRef = useRef(false);

  // Keep ref in sync with state
  useEffect(() => {
    isAwakeRef.current = isAwake;
  }, [isAwake]);

  // Load voices when available
  useEffect(() => {
    const handleVoicesChanged = () => {
      voicesLoadedRef.current = true;
      console.log('Voices loaded:', window.speechSynthesis.getVoices().length);
    };

    window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
    
    // Try to load voices immediately
    if (window.speechSynthesis.getVoices().length > 0) {
      voicesLoadedRef.current = true;
      console.log('Voices already available:', window.speechSynthesis.getVoices().length);
    }

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
    };
  }, []);

  // Save messages to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  const speak = useCallback((text: string) => {
    try {
      if (!text || text.trim().length === 0) {
        console.warn('Empty text provided to speak function');
        return;
      }

      console.log('=== SPEAK FUNCTION CALLED ===');
      console.log('Text to speak:', text);
      
      // Pause speech recognition while speaking to avoid self-triggering
      if (recognitionInstanceRef.current && !isSpeakingRef.current) {
        try {
          recognitionInstanceRef.current.abort();
          console.log('Paused recognition for speech output');
        } catch (e) {
          console.log('Could not pause recognition:', e);
        }
      }

      isSpeakingRef.current = true;
      
      // Cancel any previous speech
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Set language  
      utterance.lang = language || 'en-US';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      
      // Get available voices
      const voices = window.speechSynthesis.getVoices();
      console.log('Available voices:', voices.length);
      
      if (voices && voices.length > 0) {
        let selectedVoice = voices.find(v => v.lang.startsWith(language?.split('-')[0] || 'en'));
        if (!selectedVoice) {
          selectedVoice = voices[0];
        }
        if (selectedVoice) {
          utterance.voice = selectedVoice;
          console.log('Selected voice:', selectedVoice.name);
        }
      }
      
      utterance.onstart = () => {
        console.log('✓ Speech STARTED - recognition paused');
        isSpeakingRef.current = true;
      };
      
      utterance.onend = () => {
        console.log('✓ Speech ENDED - resuming recognition in 500ms');
        isSpeakingRef.current = false;
        
        // Restart recognition after a delay to avoid picking up tail end of speech
        setTimeout(() => {
          if (recognitionInstanceRef.current && !isAbortingRef.current) {
            try {
              recognitionInstanceRef.current.start();
              console.log('✓ Recognition resumed after speech');
            } catch (e) {
              console.log('Could not resume recognition:', e);
            }
          }
        }, 500);
      };
      
      utterance.onerror = (error) => {
        console.error('✗ Speech ERROR:', error.error);
        isSpeakingRef.current = false;
        
        // Resume recognition even on error
        setTimeout(() => {
          if (recognitionInstanceRef.current && !isAbortingRef.current) {
            try {
              recognitionInstanceRef.current.start();
              console.log('Resume recognition after speech error');
            } catch (e) {
              console.log('Could not resume recognition after error:', e);
            }
          }
        }, 500);
      };
      
      console.log('Starting speech synthesis');
      window.speechSynthesis.speak(utterance);
      
    } catch (error) {
      console.error('FATAL ERROR in speak function:', error);
      isSpeakingRef.current = false;
    }
  }, [language]);

  const safeRestartRecognition = useCallback(() => {
    // Don't restart if we're speaking
    if (isSpeakingRef.current) {
      console.log('Skipping restart - assistant is speaking');
      return;
    }

    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
    }
    
    restartTimeoutRef.current = setTimeout(() => {
      if (recognitionInstanceRef.current && !isSpeakingRef.current && !isAbortingRef.current) {
        try {
          recognitionInstanceRef.current.start();
          console.log('Speech recognition restarted');
        } catch (e) {
          console.error('Failed to restart recognition:', e);
          // Retry in 2 seconds
          if (restartTimeoutRef.current) {
            clearTimeout(restartTimeoutRef.current);
          }
          restartTimeoutRef.current = setTimeout(() => {
            safeRestartRecognition();
          }, 2000);
        }
      }
    }, 300);
  }, []);

  // Initialize speech recognition - always on for wake word detection
  useEffect(() => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      toast.error('Speech recognition is not supported in your browser.');
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognitionInstance = new SpeechRecognition();
    recognitionInstanceRef.current = recognitionInstance;
    
    recognitionInstance.continuous = true;
    recognitionInstance.interimResults = true;
    recognitionInstance.lang = language;
    recognitionInstance.maxAlternatives = 1;

    recognitionInstance.onstart = () => {
      console.log('Recognition started - listening for wake word');
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
      }
    };

    recognitionInstance.onresult = async (event: any) => {
      // Skip processing if assistant is currently speaking (avoid self-triggering)
      if (isSpeakingRef.current) {
        console.log('Skipping transcription - assistant is speaking');
        return;
      }

      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }

      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      const combined = (finalTranscript || interimTranscript).toLowerCase().trim();
      console.log('Transcript:', combined, 'Awake:', isAwakeRef.current, 'Speaking:', isSpeakingRef.current);

      // If not awake, listen for wake word
      if (!isAwakeRef.current) {
        if (combined.includes(WAKE_WORD)) {
          console.log('Wake word detected! Baby is awake.');
          isAwakeRef.current = true;
          setIsAwake(true);
          setCurrentTranscript('');
          speak('Yes! I am here. How can I help you?');
          toast.success('Baby is awake! 👶 Listening for your commands...');
        }
        return;
      }

      // If awake, check for stop phrase
      if (combined.includes(STOP_PHRASE)) {
        console.log('Stop phrase detected! Baby going to sleep.');
        isAwakeRef.current = false;
        setIsAwake(false);
        setCurrentTranscript('');
        speak('Okay, going to sleep. Say Baby to wake me up again.');
        toast.info('Baby is sleeping 😴 Say "Baby" to wake up.');
        return;
      }

      // Show interim results when awake
      if (interimTranscript && isAwakeRef.current) {
        setCurrentTranscript(interimTranscript);
      }

      // Process final transcript when awake
      if (finalTranscript && isAwakeRef.current) {
        setCurrentTranscript(finalTranscript);
        
        silenceTimerRef.current = setTimeout(async () => {
          const transcript = finalTranscript.trim();
          if (!transcript) return;

          const cleanedTranscript = transcript.replace(/\bbaby\b/gi, '').trim();
          if (!cleanedTranscript) return;

          console.log('Processing final transcript:', cleanedTranscript);
          
          if (isProcessingRef.current) {
            console.log('Already processing, ignoring duplicate');
            return;
          }
          
          if (lastRequestRef.current === cleanedTranscript) {
            console.log('Duplicate request detected, ignoring');
            return;
          }
          
          const now = Date.now();
          if (now < cooldownUntilRef.current) {
            const remainingSeconds = Math.ceil((cooldownUntilRef.current - now) / 1000);
            toast.error(`Please wait ${remainingSeconds} more seconds before trying again.`);
            return;
          }
          
          setCurrentTranscript('');
          isProcessingRef.current = true;
          lastRequestRef.current = cleanedTranscript;
          
          const userMessage: Message = {
            role: 'user',
            content: cleanedTranscript,
            timestamp: Date.now(),
          };
          
          setMessages(prev => [...prev, userMessage]);
          setIsProcessing(true);

          try {
            const userEmail = localStorage.getItem('userGmailAddress') || '';
            
            const { data, error } = await supabase.functions.invoke('voice-ai', {
              body: { 
                message: cleanedTranscript,
                userEmail: userEmail,
                pwdMode: pwdModeActive
              }
            });

            console.log('Supabase response:', { data, error });

            if (error) {
              console.error('Supabase error:', error);
              if (error.message?.includes('429') || error.message?.includes('rate limit')) {
                cooldownUntilRef.current = Date.now() + COOLDOWN_DURATION;
                setIsCooldown(true);
                toast.error('Service is busy. Waiting 3 seconds...');
                setTimeout(() => setIsCooldown(false), COOLDOWN_DURATION);
                return;
              }
              throw error;
            }

            if (data?.error) {
              toast.error(data.error);
              return;
            }

            if (data?.isRateLimited) {
              cooldownUntilRef.current = Date.now() + COOLDOWN_DURATION;
              setIsCooldown(true);
              setTimeout(() => setIsCooldown(false), COOLDOWN_DURATION);
            }

            console.log('Speaking response:', data?.response);
            const assistantMessage: Message = {
              role: 'assistant',
              content: data?.response || 'Got it',
              timestamp: Date.now(),
            };
            
            setMessages(prev => [...prev, assistantMessage]);
            
            if (data?.response) {
              console.log('Calling speak with:', data.response);
              speak(data.response);
            } else {
              console.warn('No response field in data:', data);
            }

            if (data?.type === 'command' && data?.url) {
              window.open(data.url, '_blank');
            }
            if (data?.type === 'camera' && data?.action && onCameraAction) {
              onCameraAction(data.action);
            }
            if (data?.type === 'generate-ppt' && data?.topic && onGeneratePPT) {
              onGeneratePPT(data.topic);
            }
            if (data?.type === 'generate-image' && data?.description && onGenerateImage) {
              onGenerateImage(data.description);
            }
          } catch (error) {
            console.error('Error:', error);
            toast.error('Failed to process your request. Please try again.');
          } finally {
            setIsProcessing(false);
            isProcessingRef.current = false;
            setTimeout(() => {
              lastRequestRef.current = '';
            }, 500);
          }
        }, 600);
      }
    };

    recognitionInstance.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      
      // If we intentionally aborted, don't process error
      if (isAbortingRef.current) {
        console.log('Skipping error handler - intentional abort');
        return;
      }
      
      // Don't restart if assistant is speaking
      if (isSpeakingRef.current) {
        console.log('Skipping error handler - assistant is speaking');
        return;
      }
      
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
      setCurrentTranscript('');
      
      if (event.error === 'not-allowed') {
        toast.error('Microphone access denied. Please allow microphone access.');
      } else if (event.error === 'network') {
        console.log('Network error, will restart recognition');
        safeRestartRecognition();
        return;
      } else if (event.error === 'aborted') {
        console.log('Recognition was aborted');
        return;
      } else if (event.error === 'no-speech') {
        console.log('No speech detected, continuing to listen');
        safeRestartRecognition();
        return;
      } else {
        console.log('Other error:', event.error, '- attempting restart');
      }
      
      // Auto-restart on other errors to keep passive listening alive
      safeRestartRecognition();
    };

    recognitionInstance.onend = () => {
      console.log('Recognition ended. Speaking:', isSpeakingRef.current, 'Aborting:', isAbortingRef.current);
      
      // Only restart if we're not speaking or intentionally aborting
      if (!isSpeakingRef.current && !isAbortingRef.current) {
        console.log('Auto-restarting recognition');
        safeRestartRecognition();
      } else {
        console.log('Skipping auto-restart - speaking or intentionally aborted');
        // Reset abort flag if it was set
        if (isAbortingRef.current) {
          setTimeout(() => {
            isAbortingRef.current = false;
            console.log('Reset abort flag');
          }, 100);
        }
      }
    };

    setRecognition(recognitionInstance);

    // Auto-start passive listening
    try {
      recognitionInstance.start();
      setIsPassiveListening(true);
      console.log('Passive listening started - waiting for wake word "Baby"');
    } catch (e) {
      console.error('Failed to start recognition:', e);
      // Try again after delay
      setTimeout(() => {
        try {
          recognitionInstance.start();
        } catch (e2) {
          console.error('Failed to start recognition on retry:', e2);
        }
      }, 1000);
    }

    return () => {
      isAbortingRef.current = true;
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
      try {
        recognitionInstance.abort();
      } catch (e) {
        console.log('Error aborting recognition:', e);
      }
      recognitionInstanceRef.current = null;
    };
  }, [language, safeRestartRecognition]);

  // Update recognition language and restart when language changes
  useEffect(() => {
    if (recognition && recognitionInstanceRef.current) {
      recognitionInstanceRef.current.lang = language;
      // Restart recognition to apply language change
      try {
        recognitionInstanceRef.current.abort();
        setTimeout(() => {
          try {
            recognitionInstanceRef.current.start();
            console.log('Recognition restarted with language:', language);
          } catch (e) {
            console.error('Failed to restart with new language:', e);
          }
        }, 200);
      } catch (e) {
        console.error('Error updating language:', e);
      }
    }
  }, [language, recognition]);

  const clearHistory = useCallback(() => {
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
    toast.success('History cleared');
  }, []);

  return {
    messages,
    isAwake,
    isListening: isAwake, // backward compat
    isProcessing,
    isCooldown,
    currentTranscript,
    isPassiveListening,
    clearHistory,
  };
};
