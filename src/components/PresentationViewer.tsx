import { useState } from "react";
import { ChevronLeft, ChevronRight, Download, X, FileText, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import pptxgen from "pptxgenjs";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { toast } from "@/hooks/use-toast";

interface Slide {
  type: string;
  title?: string;
  subtitle?: string;
  bullets?: string[];
  quote?: string;
  author?: string;
  leftTitle?: string;
  leftBullets?: string[];
  rightTitle?: string;
  rightBullets?: string[];
  callToAction?: string;
}

interface Presentation {
  title: string;
  slides: Slide[];
}

interface PresentationViewerProps {
  presentation: Presentation;
  onClose: () => void;
}

export const PresentationViewer = ({ presentation, onClose }: PresentationViewerProps) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  const nextSlide = () => {
    if (currentSlide < presentation.slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  const exportToPPTX = async () => {
    setIsExporting(true);
    try {
      const pptx = new pptxgen();
      pptx.title = presentation.title;
      pptx.author = "Voice Assistant";
      
      presentation.slides.forEach((slide) => {
        const pptSlide = pptx.addSlide();
        pptSlide.background = { color: "1a1a2e" };

        switch (slide.type) {
          case "title":
            pptSlide.addText(slide.title || "", {
              x: 0.5,
              y: 2,
              w: "90%",
              fontSize: 44,
              bold: true,
              color: "FFFFFF",
              align: "center",
            });
            if (slide.subtitle) {
              pptSlide.addText(slide.subtitle, {
                x: 0.5,
                y: 3.2,
                w: "90%",
                fontSize: 24,
                color: "8B5CF6",
                align: "center",
              });
            }
            break;

          case "content":
            pptSlide.addText(slide.title || "", {
              x: 0.5,
              y: 0.5,
              w: "90%",
              fontSize: 32,
              bold: true,
              color: "FFFFFF",
            });
            if (slide.bullets) {
              slide.bullets.forEach((bullet, idx) => {
                pptSlide.addText(`• ${bullet}`, {
                  x: 0.7,
                  y: 1.5 + idx * 0.8,
                  w: "85%",
                  fontSize: 20,
                  color: "E0E0E0",
                });
              });
            }
            break;

          case "two-column":
            pptSlide.addText(slide.title || "", {
              x: 0.5,
              y: 0.5,
              w: "90%",
              fontSize: 32,
              bold: true,
              color: "FFFFFF",
            });
            pptSlide.addText(slide.leftTitle || "", {
              x: 0.5,
              y: 1.3,
              w: "40%",
              fontSize: 22,
              bold: true,
              color: "8B5CF6",
            });
            slide.leftBullets?.forEach((bullet, idx) => {
              pptSlide.addText(`• ${bullet}`, {
                x: 0.7,
                y: 1.9 + idx * 0.6,
                w: "40%",
                fontSize: 16,
                color: "E0E0E0",
              });
            });
            pptSlide.addText(slide.rightTitle || "", {
              x: 5.2,
              y: 1.3,
              w: "40%",
              fontSize: 22,
              bold: true,
              color: "8B5CF6",
            });
            slide.rightBullets?.forEach((bullet, idx) => {
              pptSlide.addText(`• ${bullet}`, {
                x: 5.4,
                y: 1.9 + idx * 0.6,
                w: "40%",
                fontSize: 16,
                color: "E0E0E0",
              });
            });
            break;

          case "quote":
            pptSlide.addText(`"${slide.quote}"`, {
              x: 0.5,
              y: 2,
              w: "90%",
              fontSize: 28,
              italic: true,
              color: "FFFFFF",
              align: "center",
            });
            if (slide.author) {
              pptSlide.addText(`— ${slide.author}`, {
                x: 0.5,
                y: 3.5,
                w: "90%",
                fontSize: 20,
                color: "8B5CF6",
                align: "center",
              });
            }
            break;

          case "conclusion":
            pptSlide.addText(slide.title || "Conclusion", {
              x: 0.5,
              y: 0.5,
              w: "90%",
              fontSize: 32,
              bold: true,
              color: "FFFFFF",
            });
            slide.bullets?.forEach((bullet, idx) => {
              pptSlide.addText(`✓ ${bullet}`, {
                x: 0.7,
                y: 1.5 + idx * 0.7,
                w: "85%",
                fontSize: 20,
                color: "E0E0E0",
              });
            });
            if (slide.callToAction) {
              pptSlide.addText(slide.callToAction, {
                x: 0.5,
                y: 4.5,
                w: "90%",
                fontSize: 24,
                bold: true,
                color: "8B5CF6",
                align: "center",
              });
            }
            break;
        }
      });

      await pptx.writeFile({ fileName: `${presentation.title.replace(/[^a-z0-9]/gi, '_')}.pptx` });
      toast({ title: "Success", description: "Presentation exported as PPTX!" });
    } catch (error) {
      console.error("Export error:", error);
      toast({ title: "Error", description: "Failed to export PPTX", variant: "destructive" });
    }
    setIsExporting(false);
  };

  const exportToPDF = async () => {
    setIsExporting(true);
    try {
      const pdf = new jsPDF("landscape", "mm", "a4");
      const slideElement = document.getElementById("slide-content");
      
      for (let i = 0; i < presentation.slides.length; i++) {
        setCurrentSlide(i);
        await new Promise(resolve => setTimeout(resolve, 100));
        
        if (slideElement) {
          const canvas = await html2canvas(slideElement, { 
            backgroundColor: "#1a1a2e",
            scale: 2 
          });
          const imgData = canvas.toDataURL("image/png");
          
          if (i > 0) pdf.addPage();
          pdf.addImage(imgData, "PNG", 0, 0, 297, 210);
        }
      }
      
      pdf.save(`${presentation.title.replace(/[^a-z0-9]/gi, '_')}.pdf`);
      toast({ title: "Success", description: "Presentation exported as PDF!" });
    } catch (error) {
      console.error("PDF export error:", error);
      toast({ title: "Error", description: "Failed to export PDF", variant: "destructive" });
    }
    setIsExporting(false);
  };

  const slide = presentation.slides[currentSlide];

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border/50">
        <h2 className="text-lg font-semibold text-foreground">{presentation.title}</h2>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={exportToPPTX}
            disabled={isExporting}
            className="gap-2"
          >
            <FileText className="h-4 w-4" />
            Export PPTX
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={exportToPDF}
            disabled={isExporting}
            className="gap-2"
          >
            <Image className="h-4 w-4" />
            Export PDF
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Slide Content */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div
          id="slide-content"
          className="w-full max-w-4xl aspect-video bg-gradient-to-br from-[#1a1a2e] to-[#16213e] rounded-2xl shadow-2xl p-8 flex flex-col justify-center relative overflow-hidden"
        >
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-secondary/10 rounded-full blur-3xl" />

          {slide.type === "title" && (
            <div className="text-center relative z-10">
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">{slide.title}</h1>
              {slide.subtitle && (
                <p className="text-xl md:text-2xl text-primary">{slide.subtitle}</p>
              )}
            </div>
          )}

          {slide.type === "content" && (
            <div className="relative z-10">
              <h2 className="text-3xl font-bold text-white mb-6">{slide.title}</h2>
              <ul className="space-y-4">
                {slide.bullets?.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-lg text-gray-200">
                    <span className="text-primary mt-1">•</span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {slide.type === "two-column" && (
            <div className="relative z-10">
              <h2 className="text-3xl font-bold text-white mb-6">{slide.title}</h2>
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <h3 className="text-xl font-semibold text-primary mb-3">{slide.leftTitle}</h3>
                  <ul className="space-y-2">
                    {slide.leftBullets?.map((bullet, idx) => (
                      <li key={idx} className="text-gray-200 flex items-start gap-2">
                        <span className="text-primary">•</span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-primary mb-3">{slide.rightTitle}</h3>
                  <ul className="space-y-2">
                    {slide.rightBullets?.map((bullet, idx) => (
                      <li key={idx} className="text-gray-200 flex items-start gap-2">
                        <span className="text-primary">•</span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {slide.type === "quote" && (
            <div className="text-center relative z-10">
              <p className="text-2xl md:text-3xl italic text-white mb-4">"{slide.quote}"</p>
              {slide.author && (
                <p className="text-lg text-primary">— {slide.author}</p>
              )}
            </div>
          )}

          {slide.type === "conclusion" && (
            <div className="relative z-10">
              <h2 className="text-3xl font-bold text-white mb-6">{slide.title}</h2>
              <ul className="space-y-3 mb-6">
                {slide.bullets?.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-lg text-gray-200">
                    <span className="text-green-400">✓</span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
              {slide.callToAction && (
                <p className="text-xl font-semibold text-primary text-center mt-8">
                  {slide.callToAction}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-center gap-4 p-4 border-t border-border/50">
        <Button
          variant="outline"
          size="icon"
          onClick={prevSlide}
          disabled={currentSlide === 0}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        
        <div className="flex items-center gap-2">
          {presentation.slides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSlide(idx)}
              className={cn(
                "w-2 h-2 rounded-full transition-all",
                idx === currentSlide
                  ? "bg-primary w-6"
                  : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
              )}
            />
          ))}
        </div>
        
        <span className="text-sm text-muted-foreground mx-4">
          {currentSlide + 1} / {presentation.slides.length}
        </span>
        
        <Button
          variant="outline"
          size="icon"
          onClick={nextSlide}
          disabled={currentSlide === presentation.slides.length - 1}
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
};
