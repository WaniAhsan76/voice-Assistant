import { Mic, MicOff } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

interface VoiceButtonProps {
  isListening: boolean;
  onClick: () => void;
  disabled?: boolean;
}

export const VoiceButton = ({ isListening, onClick, disabled = false }: VoiceButtonProps) => {
  return (
    <div className="relative flex items-center justify-center">
      {isListening && (
        <>
          {/* Multiple animated wave rings */}
          <div className="absolute inset-0 animate-listening-wave rounded-full bg-gradient-primary opacity-40" 
               style={{ animationDelay: '0s' }} />
          <div className="absolute inset-[-12px] animate-listening-wave rounded-full bg-gradient-secondary opacity-30" 
               style={{ animationDelay: '0.3s' }} />
          <div className="absolute inset-[-24px] animate-listening-wave rounded-full bg-accent/20" 
               style={{ animationDelay: '0.6s' }} />
          {/* Glow effect */}
          <div className="absolute inset-[-8px] rounded-full bg-gradient-glow animate-pulse-glow" />
        </>
      )}
      <Button
        size="lg"
        onClick={onClick}
        disabled={disabled}
        className={cn(
          "relative h-24 w-24 rounded-full transition-all duration-500 ease-out",
          "border-2 backdrop-blur-sm",
          disabled && "opacity-50 cursor-not-allowed",
          isListening 
            ? "bg-gradient-secondary border-accent shadow-glow-accent scale-110 animate-pulse-glow" 
            : "bg-gradient-primary border-primary/30 shadow-strong hover:scale-105 hover:shadow-glow"
        )}
      >
        <div className="relative">
          {isListening ? (
            <MicOff className="h-10 w-10 text-primary-foreground drop-shadow-lg" />
          ) : (
            <Mic className="h-10 w-10 text-primary-foreground drop-shadow-lg" />
          )}
        </div>
      </Button>
    </div>
  );
};
