import { useState, useEffect, useCallback } from 'react';
import { Button } from './ui/button';
import { LANGUAGES } from './LanguageSelector';
import { ChevronRight, ChevronLeft, Volume2, HelpCircle, X } from 'lucide-react';

interface PWDModeGuideProps {
  isActive: boolean;
  selectedLanguage: string;
  onLanguageSelect: (lang: string) => void;
  onClose: () => void;
}

type GuideStep = 
  | 'welcome'
  | 'language-select'
  | 'language-confirm'
  | 'how-it-works'
  | 'feature-voice'
  | 'feature-apps'
  | 'feature-camera'
  | 'feature-email'
  | 'feature-music'
  | 'feature-images'
  | 'feature-presentations'
  | 'feature-search'
  | 'ready';

const GUIDE_CONTENT: Record<string, Record<GuideStep, { title: string; content: string; examples?: string[] }>> = {
  'en-IN': {
    'welcome': {
      title: 'Welcome to AI Voice Assistant',
      content: 'Hello! I am your AI Voice Assistant with special accessibility mode. I will guide you step by step. This assistant supports multiple languages. Let me help you get started.',
    },
    'language-select': {
      title: 'Choose Your Language',
      content: 'Please select your preferred language from the options below. I will continue all guidance in your selected language.',
    },
    'language-confirm': {
      title: 'Language Confirmed',
      content: 'Great! I will now continue in your selected language. Let me explain how this assistant works.',
    },
    'how-it-works': {
      title: 'How to Use This App',
      content: 'You can interact with me using your voice or by typing. To use voice, click the big microphone button and speak your command. I will listen, understand, and respond. Let me now show you what I can do.',
    },
    'feature-voice': {
      title: 'Voice Commands',
      content: 'Click the microphone button and speak clearly. I will show what you said and respond with voice and text. You can ask questions or give commands.',
      examples: ['What is the weather today?', 'Tell me a joke', 'What time is it?'],
    },
    'feature-apps': {
      title: 'Open Apps and Websites',
      content: 'I can open popular apps and websites for you. Just tell me what you want to open.',
      examples: ['Open YouTube', 'Open Facebook', 'Open Instagram', 'Open WhatsApp'],
    },
    'feature-camera': {
      title: 'Camera Controls',
      content: 'I can control your camera. You can take photos or record videos using voice commands.',
      examples: ['Open camera', 'Take a photo', 'Record video', 'Close camera'],
    },
    'feature-email': {
      title: 'Email and WhatsApp',
      content: 'I can help you check and send emails, and also send WhatsApp messages.',
      examples: ['Check my email', 'Send email to friend', 'Send WhatsApp to Mom saying hello'],
    },
    'feature-music': {
      title: 'Play Music',
      content: 'I can play songs and music on YouTube for you. Tell me what you want to hear.',
      examples: ['Play happy songs', 'Play sad songs', 'Play lofi beats', 'Play romantic songs'],
    },
    'feature-images': {
      title: 'Create Images',
      content: 'I can create images using AI. Just describe what you want to see and I will generate it.',
      examples: ['Create an image of a sunset', 'Create an image of a cute cat', 'Create an image of mountains'],
    },
    'feature-presentations': {
      title: 'Create Presentations',
      content: 'I can create PowerPoint presentations for you. Tell me the topic and I will generate slides.',
      examples: ['Create a PPT on climate change', 'Create a presentation on technology'],
    },
    'feature-search': {
      title: 'Search and Find',
      content: 'I can search Google and find places near you using maps.',
      examples: ['Search Google for recipes', 'Find nearest hospital', 'Directions to airport'],
    },
    'ready': {
      title: 'You Are Ready!',
      content: 'Great job! You have learned all the features. Now click the microphone button and start talking to me. If you need help anytime, just say "Help" or "What can you do?" and I will guide you again.',
    },
  },
  'hi-IN': {
    'welcome': {
      title: 'AI वॉइस असिस्टेंट में आपका स्वागत है',
      content: 'नमस्ते! मैं आपका AI वॉइस असिस्टेंट हूं। मैं आपको कदम दर कदम गाइड करूंगा। यह असिस्टेंट कई भाषाओं को सपोर्ट करता है।',
    },
    'language-select': {
      title: 'अपनी भाषा चुनें',
      content: 'कृपया नीचे दिए गए विकल्पों में से अपनी पसंदीदा भाषा चुनें।',
    },
    'language-confirm': {
      title: 'भाषा की पुष्टि हो गई',
      content: 'बहुत अच्छा! अब मैं आपकी चुनी हुई भाषा में जारी रखूंगा।',
    },
    'how-it-works': {
      title: 'ऐप का उपयोग कैसे करें',
      content: 'आप अपनी आवाज़ या टाइप करके मुझसे बात कर सकते हैं। आवाज़ के लिए, बड़े माइक्रोफ़ोन बटन पर क्लिक करें और बोलें।',
    },
    'feature-voice': {
      title: 'वॉइस कमांड',
      content: 'माइक्रोफ़ोन बटन पर क्लिक करें और साफ़ बोलें। मैं सुनूंगा और जवाब दूंगा।',
      examples: ['आज मौसम कैसा है?', 'एक जोक सुनाओ', 'क्या समय हो गया?'],
    },
    'feature-apps': {
      title: 'ऐप्स और वेबसाइट खोलें',
      content: 'मैं आपके लिए ऐप्स और वेबसाइट खोल सकता हूं।',
      examples: ['Open YouTube', 'Open Facebook', 'Open WhatsApp'],
    },
    'feature-camera': {
      title: 'कैमरा कंट्रोल',
      content: 'मैं आपका कैमरा कंट्रोल कर सकता हूं। आप फोटो ले सकते हैं या वीडियो रिकॉर्ड कर सकते हैं।',
      examples: ['Open camera', 'Take a photo', 'Record video'],
    },
    'feature-email': {
      title: 'ईमेल और WhatsApp',
      content: 'मैं ईमेल चेक करने और भेजने में मदद कर सकता हूं।',
      examples: ['Check my email', 'Send WhatsApp to Mom saying hello'],
    },
    'feature-music': {
      title: 'गाने बजाएं',
      content: 'मैं YouTube पर गाने बजा सकता हूं।',
      examples: ['Play happy songs', 'Play sad songs', 'Play lofi beats'],
    },
    'feature-images': {
      title: 'इमेज बनाएं',
      content: 'मैं AI से इमेज बना सकता हूं। बताएं आप क्या देखना चाहते हैं।',
      examples: ['Create an image of sunset', 'Create an image of mountains'],
    },
    'feature-presentations': {
      title: 'प्रेजेंटेशन बनाएं',
      content: 'मैं आपके लिए PowerPoint प्रेजेंटेशन बना सकता हूं।',
      examples: ['Create a PPT on climate change'],
    },
    'feature-search': {
      title: 'खोजें और ढूंढें',
      content: 'मैं Google पर खोज सकता हूं और आस-पास की जगहें ढूंढ सकता हूं।',
      examples: ['Search Google for recipes', 'Find nearest hospital'],
    },
    'ready': {
      title: 'आप तैयार हैं!',
      content: 'बहुत अच्छा! अब माइक्रोफ़ोन बटन पर क्लिक करें और मुझसे बात करें। मदद के लिए "Help" बोलें।',
    },
  },
};

// Fallback to English for unsupported languages
const getContent = (lang: string, step: GuideStep) => {
  const langContent = GUIDE_CONTENT[lang] || GUIDE_CONTENT['en-IN'];
  return langContent[step] || GUIDE_CONTENT['en-IN'][step];
};

const STEPS_ORDER: GuideStep[] = [
  'welcome',
  'language-select',
  'language-confirm',
  'how-it-works',
  'feature-voice',
  'feature-apps',
  'feature-camera',
  'feature-email',
  'feature-music',
  'feature-images',
  'feature-presentations',
  'feature-search',
  'ready',
];

export const PWDModeGuide = ({ isActive, selectedLanguage, onLanguageSelect, onClose }: PWDModeGuideProps) => {
  const [currentStep, setCurrentStep] = useState<GuideStep>('welcome');
  const [synthesis] = useState(() => window.speechSynthesis);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speak = useCallback((text: string, lang: string = selectedLanguage) => {
    synthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.7; // Slower speech for PWD mode
    utterance.pitch = 1;
    
    const voices = synthesis.getVoices();
    const voice = voices.find(v => v.lang === lang) || voices.find(v => v.lang.startsWith(lang.split('-')[0]));
    if (voice) utterance.voice = voice;
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    
    synthesis.speak(utterance);
  }, [synthesis, selectedLanguage]);

  // Auto-speak when step changes
  useEffect(() => {
    if (!isActive) return;
    
    const content = getContent(selectedLanguage, currentStep);
    const fullText = `${content.title}. ${content.content}`;
    
    // Small delay to ensure UI is updated
    const timer = setTimeout(() => {
      speak(fullText);
    }, 500);
    
    return () => {
      clearTimeout(timer);
      synthesis.cancel();
    };
  }, [currentStep, isActive, selectedLanguage, speak, synthesis]);

  const handleNext = () => {
    const currentIndex = STEPS_ORDER.indexOf(currentStep);
    if (currentIndex < STEPS_ORDER.length - 1) {
      setCurrentStep(STEPS_ORDER[currentIndex + 1]);
    }
  };

  const handlePrev = () => {
    const currentIndex = STEPS_ORDER.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(STEPS_ORDER[currentIndex - 1]);
    }
  };

  const handleLanguageChoice = (lang: string) => {
    onLanguageSelect(lang);
    setCurrentStep('language-confirm');
  };

  const handleRepeat = () => {
    const content = getContent(selectedLanguage, currentStep);
    speak(`${content.title}. ${content.content}`);
  };

  const handleFinish = () => {
    synthesis.cancel();
    onClose();
  };

  if (!isActive) return null;

  const content = getContent(selectedLanguage, currentStep);
  const currentIndex = STEPS_ORDER.indexOf(currentStep);
  const isFirst = currentIndex === 0;
  const isLast = currentStep === 'ready';
  const isLanguageStep = currentStep === 'language-select';

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-3xl glass-effect border-2 border-primary/30 p-8 shadow-glow-strong animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-gradient-primary flex items-center justify-center animate-pulse">
              <HelpCircle className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground font-medium">PWD Accessibility Mode</p>
              <p className="text-xs text-muted-foreground">Step {currentIndex + 1} of {STEPS_ORDER.length}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleFinish} className="rounded-full">
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Progress bar */}
        <div className="w-full h-2 bg-muted rounded-full mb-8 overflow-hidden">
          <div 
            className="h-full bg-gradient-primary transition-all duration-500 rounded-full"
            style={{ width: `${((currentIndex + 1) / STEPS_ORDER.length) * 100}%` }}
          />
        </div>

        {/* Content */}
        <div className="min-h-[200px] mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-3">
            {content.title}
            {isSpeaking && (
              <span className="flex items-center gap-1 text-primary text-sm font-normal">
                <Volume2 className="h-4 w-4 animate-pulse" />
                Speaking...
              </span>
            )}
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed mb-6">
            {content.content}
          </p>

          {/* Language selection grid */}
          {isLanguageStep && (
            <div className="grid grid-cols-2 gap-3 mt-6">
              {Object.entries(LANGUAGES).map(([code, name]) => (
                <Button
                  key={code}
                  variant={selectedLanguage === code ? "default" : "outline"}
                  className="h-14 text-lg rounded-2xl"
                  onClick={() => handleLanguageChoice(code)}
                >
                  {name}
                </Button>
              ))}
            </div>
          )}

          {/* Examples */}
          {content.examples && (
            <div className="mt-4 space-y-2">
              <p className="text-sm font-semibold text-primary">Example commands:</p>
              <div className="flex flex-wrap gap-2">
                {content.examples.map((example, i) => (
                  <span key={i} className="px-4 py-2 rounded-full bg-primary/10 text-sm text-foreground border border-primary/20">
                    "{example}"
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={isFirst}
            className="rounded-2xl gap-2"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>

          <Button
            variant="ghost"
            onClick={handleRepeat}
            className="rounded-2xl gap-2"
          >
            <Volume2 className="h-4 w-4" />
            Repeat
          </Button>

          {isLast ? (
            <Button
              onClick={handleFinish}
              className="rounded-2xl gap-2 bg-gradient-primary"
            >
              Start Using
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : isLanguageStep ? (
            <Button
              onClick={handleNext}
              disabled={!selectedLanguage}
              className="rounded-2xl gap-2"
            >
              Continue
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              className="rounded-2xl gap-2"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
