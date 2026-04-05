import { useState, useEffect } from "react";
import { ChatMessage } from "@/components/ChatMessage";
import { LanguageSelector } from "@/components/LanguageSelector";
import { CameraView } from "@/components/CameraView";
import { PresentationViewer } from "@/components/PresentationViewer";
import { ImageViewer } from "@/components/ImageViewer";
import { PWDModeGuide } from "@/components/PWDModeGuide";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Trash2, Volume2, Loader2, Accessibility, Baby } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Presentation {
  title: string;
  slides: any[];
}

interface GeneratedImage {
  imageUrl: string;
  description: string;
}

const Index = () => {
  const [language, setLanguage] = useState('en-IN');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [shouldTakePhoto, setShouldTakePhoto] = useState(false);
  const [shouldStartRecording, setShouldStartRecording] = useState(false);
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [isGeneratingPPT, setIsGeneratingPPT] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<GeneratedImage | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [pwdModeActive, setPwdModeActive] = useState(false);
  const [showPwdGuide, setShowPwdGuide] = useState(false);

  useEffect(() => {
    localStorage.setItem('userGmailAddress', 'waniashan099@gmail.com');
  }, []);

  const handleCameraAction = (action: string) => {
    if (action === 'open') setCameraOpen(true);
    else if (action === 'close') { setCameraOpen(false); setShouldTakePhoto(false); setShouldStartRecording(false); }
    else if (action === 'photo') setShouldTakePhoto(true);
    else if (action === 'record') setShouldStartRecording(true);
  };

  const handleGeneratePPT = async (topic: string) => {
    setIsGeneratingPPT(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-presentation', { body: { topic } });
      if (error) throw error;
      if (data?.presentation) {
        setPresentation(data.presentation);
        toast({ title: "Success", description: "Presentation created!" });
      } else if (data?.error) {
        toast({ title: "Error", description: data.error, variant: "destructive" });
      }
    } catch (error) {
      console.error('PPT generation error:', error);
      toast({ title: "Error", description: "Failed to generate presentation.", variant: "destructive" });
    } finally {
      setIsGeneratingPPT(false);
    }
  };

  const handleGenerateImage = async (description: string) => {
    setIsGeneratingImage(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-image', { body: { description } });
      if (error) throw error;
      if (data?.imageUrl) {
        setGeneratedImage({ imageUrl: data.imageUrl, description: data.description || description });
        toast({ title: "Success", description: "Image created!" });
      } else if (data?.error) {
        toast({ title: "Error", description: data.error, variant: "destructive" });
      }
    } catch (error) {
      console.error('Image generation error:', error);
      toast({ title: "Error", description: "Failed to generate image.", variant: "destructive" });
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const { messages, isAwake, isProcessing, isCooldown, currentTranscript, isPassiveListening, clearHistory } = useVoiceAssistant(language, handleCameraAction, false, handleGeneratePPT, handleGenerateImage, pwdModeActive);

  const handlePwdModeToggle = (enabled: boolean) => {
    setPwdModeActive(enabled);
    if (enabled) setShowPwdGuide(true);
  };

  return (
    <div className="min-h-screen bg-gradient-background p-4">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <header className="mb-8 rounded-3xl glass-effect p-8 shadow-strong border border-primary/20 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-radial from-primary/5 via-transparent to-transparent animate-pulse-glow opacity-50" />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-5">
              <div className="relative flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-primary shadow-glow-strong animate-float">
                <Volume2 className="h-8 w-8 text-primary-foreground drop-shadow-lg" />
                <div className="absolute inset-0 rounded-3xl bg-gradient-glow opacity-60 animate-pulse" />
                <div className="absolute inset-[-4px] rounded-3xl border-2 border-primary/30 animate-spin-slow" style={{ animationDuration: '8s' }} />
                <div className="absolute inset-[-8px] rounded-3xl border border-accent/20 animate-spin-slow" style={{ animationDuration: '12s', animationDirection: 'reverse' }} />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-foreground tracking-tight bg-gradient-primary bg-clip-text text-transparent drop-shadow-sm mb-1">
                  Baby Assistant
                </h1>
                <p className="text-sm text-muted-foreground font-semibold flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                  Say "Baby" to wake me up
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-2 rounded-2xl glass-effect border border-accent/30">
                <Accessibility className="h-4 w-4 text-accent" />
                <span className="text-xs font-medium text-muted-foreground hidden sm:inline">PWD Mode</span>
                <Switch checked={pwdModeActive} onCheckedChange={handlePwdModeToggle} className="data-[state=checked]:bg-accent" />
              </div>
              <LanguageSelector value={language} onChange={setLanguage} />
              {messages.length > 0 && (
                <Button variant="outline" size="icon" onClick={clearHistory} className="rounded-2xl border-border/50 glass-effect hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition-all duration-300 hover:scale-110 hover:rotate-12">
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </header>

        {/* Chat History */}
        <div className="mb-8 rounded-3xl glass-effect p-6 shadow-strong border border-primary/10 relative overflow-hidden group hover:border-primary/30 transition-all duration-500">
          <div className="absolute inset-0 bg-gradient-shimmer opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <ScrollArea className="h-[400px] pr-4 relative z-10">
            {messages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-center">
                <div className="space-y-2">
                  <p className="text-lg font-medium text-muted-foreground">
                    Ready to assist you
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Say <span className="font-bold text-primary">"Baby"</span> to wake me up, then speak your command
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Say <span className="font-bold text-destructive">"Baby Stop"</span> to put me to sleep
                  </p>
                  <div className="mt-4 space-y-2 text-xs text-muted-foreground">
                    <p className="font-bold text-sm text-primary">🎤 Say Any of These Commands:</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div className="rounded-xl glass-effect p-3 border border-primary/20">
                        <p className="font-semibold text-foreground mb-1">📱 Apps & Social</p>
                        <p>"Open YouTube" • "Open Gmail"</p>
                        <p>"Open Facebook" • "Open Instagram"</p>
                        <p>"Open WhatsApp"</p>
                      </div>
                      <div className="rounded-xl glass-effect p-3 border border-secondary/20">
                        <p className="font-semibold text-foreground mb-1">📸 Camera</p>
                        <p>"Open Camera" • "Close Camera"</p>
                        <p>"Take Photo" • "Record Video"</p>
                      </div>
                      <div className="rounded-xl glass-effect p-3 border border-accent/20">
                        <p className="font-semibold text-foreground mb-1">💬 WhatsApp</p>
                        <p>"Send WhatsApp to [name] saying [message]"</p>
                        <p>"Read my WhatsApp messages"</p>
                      </div>
                      <div className="rounded-xl glass-effect p-3 border border-primary/20">
                        <p className="font-semibold text-foreground mb-1">📧 Email</p>
                        <p>"Check my emails" • "Send email to [name]"</p>
                        <p>"Search Gmail for [keyword]"</p>
                      </div>
                      <div className="rounded-xl glass-effect p-3 border border-secondary/20">
                        <p className="font-semibold text-foreground mb-1">🎵 YouTube Music</p>
                        <p>"Play [song name]"</p>
                        <p>"Play lofi beats" • "Play sad songs"</p>
                      </div>
                      <div className="rounded-xl glass-effect p-3 border border-primary/20">
                        <p className="font-semibold text-foreground mb-1">📊 Presentations</p>
                        <p>"Create a PPT on [topic]"</p>
                      </div>
                      <div className="rounded-xl glass-effect p-3 border border-accent/20">
                        <p className="font-semibold text-foreground mb-1">🎨 Image Generation</p>
                        <p>"Create an image of [description]"</p>
                      </div>
                      <div className="rounded-xl glass-effect p-3 border border-accent/20">
                        <p className="font-semibold text-foreground mb-1">🌍 Location & Weather</p>
                        <p>"What's the weather?"</p>
                        <p>"Find nearest [place]"</p>
                      </div>
                      <div className="rounded-xl glass-effect p-3 border border-primary/20">
                        <p className="font-semibold text-foreground mb-1">🔍 Search</p>
                        <p>"Search Google for [query]"</p>
                      </div>
                      <div className="rounded-xl glass-effect p-3 border border-secondary/20">
                        <p className="font-semibold text-foreground mb-1">🤖 AI Chat</p>
                        <p>Ask me anything!</p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-amber-600 dark:text-amber-400 text-center font-semibold">
                      💡 Just say "Baby" first, then speak naturally!
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message, index) => (
                  <ChatMessage key={index} message={message} />
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Baby Status Indicator (replaces Voice Button) */}
        <div className="flex flex-col items-center gap-8 relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-gradient-radial from-primary/10 to-transparent rounded-full blur-3xl animate-pulse-glow" />
          
          <div className="relative z-10">
            {/* Baby Avatar */}
            <div className="relative flex items-center justify-center">
              {isAwake && (
                <>
                  <div className="absolute inset-0 animate-listening-wave rounded-full bg-gradient-primary opacity-40" style={{ animationDelay: '0s' }} />
                  <div className="absolute inset-[-12px] animate-listening-wave rounded-full bg-gradient-secondary opacity-30" style={{ animationDelay: '0.3s' }} />
                  <div className="absolute inset-[-24px] animate-listening-wave rounded-full bg-accent/20" style={{ animationDelay: '0.6s' }} />
                  <div className="absolute inset-[-8px] rounded-full bg-gradient-glow animate-pulse-glow" />
                </>
              )}
              <div className={`relative h-24 w-24 rounded-full flex items-center justify-center transition-all duration-500 ease-out border-2 backdrop-blur-sm ${
                isAwake 
                  ? "bg-gradient-secondary border-accent shadow-glow-accent scale-110 animate-pulse-glow" 
                  : "bg-gradient-primary border-primary/30 shadow-strong"
              }`}>
                <span className="text-4xl">{isAwake ? '👶' : '😴'}</span>
              </div>
            </div>
          </div>
          
          <div className="text-center space-y-4 relative z-10 w-full max-w-2xl">
            {currentTranscript && (
              <div className="mb-4 rounded-3xl glass-effect px-8 py-4 border-2 border-primary/40 shadow-glow-strong animate-fade-in backdrop-blur-md">
                <p className="text-lg text-foreground font-semibold bg-gradient-primary bg-clip-text text-transparent">
                  "{currentTranscript}"
                </p>
              </div>
            )}
            <div className="rounded-2xl glass-effect px-8 py-4 border border-border/40 shadow-soft backdrop-blur-md">
              {isCooldown ? (
                <div className="flex items-center gap-3 justify-center">
                  <div className="h-3 w-3 rounded-full bg-destructive animate-pulse" />
                  <p className="text-base font-bold text-destructive">Cooling down... Please wait</p>
                </div>
              ) : isProcessing ? (
                <div className="flex items-center gap-3 justify-center">
                  <div className="h-3 w-3 rounded-full bg-primary animate-bounce" />
                  <div className="h-3 w-3 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="h-3 w-3 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0.2s' }} />
                  <p className="text-base font-bold text-primary ml-2">Processing your request...</p>
                </div>
              ) : isAwake ? (
                <div className="flex items-center gap-3 justify-center">
                  <div className="relative">
                    <div className="h-3 w-3 rounded-full bg-accent animate-ping absolute" />
                    <div className="h-3 w-3 rounded-full bg-accent" />
                  </div>
                  <p className="text-base font-bold text-accent">👶 Baby is awake! Listening... Say "Baby Stop" to sleep</p>
                  <div className="relative">
                    <div className="h-3 w-3 rounded-full bg-accent animate-ping absolute" />
                    <div className="h-3 w-3 rounded-full bg-accent" />
                  </div>
                </div>
              ) : (
                <p className="text-base text-muted-foreground font-semibold">
                  😴 Baby is sleeping... Say <span className="text-primary font-bold">"Baby"</span> to wake up
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="mt-12 grid gap-5 sm:grid-cols-4">
          <div className="group rounded-3xl glass-effect p-6 shadow-soft border border-primary/20 hover:border-primary/50 transition-all duration-500 hover:shadow-glow-strong hover:scale-105 cursor-pointer relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-primary opacity-0 group-hover:opacity-10 transition-opacity duration-500" />
            <h3 className="mb-2 font-bold text-foreground text-base relative z-10">🎯 Smart Commands</h3>
            <p className="text-sm text-muted-foreground relative z-10">Control apps, camera, and messaging</p>
          </div>
          <div className="group rounded-3xl glass-effect p-6 shadow-soft border border-secondary/20 hover:border-secondary/50 transition-all duration-500 hover:shadow-glow-strong hover:scale-105 cursor-pointer relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-secondary opacity-0 group-hover:opacity-10 transition-opacity duration-500" />
            <h3 className="mb-2 font-bold text-foreground text-base relative z-10">🤖 AI Powered</h3>
            <p className="text-sm text-muted-foreground relative z-10">Intelligent answers in real-time</p>
          </div>
          <div className="group rounded-3xl glass-effect p-6 shadow-soft border border-accent/20 hover:border-accent/50 transition-all duration-500 hover:shadow-glow-strong hover:scale-105 cursor-pointer relative overflow-hidden">
            <div className="absolute inset-0 bg-accent/20 opacity-0 group-hover:opacity-30 transition-opacity duration-500" />
            <h3 className="mb-2 font-bold text-foreground text-base relative z-10">📧 Email & WhatsApp</h3>
            <p className="text-sm text-muted-foreground relative z-10">Check emails and send messages</p>
          </div>
          <div className="group rounded-3xl glass-effect p-6 shadow-soft border border-primary/20 hover:border-primary/50 transition-all duration-500 hover:shadow-glow-strong hover:scale-105 cursor-pointer relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-primary opacity-0 group-hover:opacity-10 transition-opacity duration-500" />
            <h3 className="mb-2 font-bold text-foreground text-base relative z-10">🌍 Multi-Language</h3>
            <p className="text-sm text-muted-foreground relative z-10">Supports 10+ languages</p>
          </div>
        </div>
      </div>

      {cameraOpen && (
        <CameraView
          onClose={() => setCameraOpen(false)}
          shouldTakePhoto={shouldTakePhoto}
          onPhotoTaken={() => setShouldTakePhoto(false)}
          shouldStartRecording={shouldStartRecording}
          onRecordingStarted={() => setShouldStartRecording(false)}
        />
      )}

      {presentation && (
        <PresentationViewer
          presentation={presentation}
          onClose={() => setPresentation(null)}
        />
      )}

      {generatedImage && false && (
        <ImageViewer
          imageUrl={generatedImage.imageUrl}
          description={generatedImage.description}
          onClose={() => setGeneratedImage(null)}
        />
      )}

      {isGeneratingPPT && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="glass-effect rounded-3xl p-8 border border-primary/30 shadow-glow-strong text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-lg font-bold text-foreground">Generating Presentation...</p>
            <p className="text-sm text-muted-foreground">AI is creating your slides</p>
          </div>
        </div>
      )}

      {isGeneratingImage && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="glass-effect rounded-3xl p-8 border border-accent/30 shadow-glow-strong text-center">
            <Loader2 className="h-12 w-12 animate-spin text-accent mx-auto mb-4" />
            <p className="text-lg font-bold text-foreground">Generating Image...</p>
            <p className="text-sm text-muted-foreground">AI is creating your image</p>
          </div>
        </div>
      )}

      {showPwdGuide && (
        <PWDModeGuide
          isActive={pwdModeActive}
          selectedLanguage={language}
          onLanguageSelect={setLanguage}
          onClose={() => setShowPwdGuide(false)}
        />
      )}
    </div>
  );
};

export default Index;
