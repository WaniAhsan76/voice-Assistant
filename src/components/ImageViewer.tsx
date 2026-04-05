import { X, Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

interface ImageViewerProps {
  imageUrl: string;
  description: string;
  onClose: () => void;
}

export const ImageViewer = ({ imageUrl, description, onClose }: ImageViewerProps) => {
  const handleDownload = async () => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `generated-image-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: "Success", description: "Image downloaded successfully!" });
    } catch (error) {
      console.error('Download error:', error);
      toast({ title: "Error", description: "Failed to download image", variant: "destructive" });
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        const file = new File([blob], 'generated-image.png', { type: 'image/png' });
        await navigator.share({
          title: 'AI Generated Image',
          text: description,
          files: [file]
        });
      } else {
        await navigator.clipboard.writeText(imageUrl);
        toast({ title: "Copied!", description: "Image URL copied to clipboard" });
      }
    } catch (error) {
      console.error('Share error:', error);
      toast({ title: "Info", description: "Sharing not available", variant: "destructive" });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-md p-4">
      <div className="relative w-full max-w-4xl rounded-3xl glass-effect border border-primary/30 shadow-glow-strong overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border/30">
          <h2 className="text-xl font-bold text-foreground">Generated Image</h2>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={handleShare}
              className="rounded-xl hover:bg-primary/10"
            >
              <Share2 className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleDownload}
              className="rounded-xl hover:bg-primary/10"
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={onClose}
              className="rounded-xl hover:bg-destructive hover:text-destructive-foreground"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Image */}
        <div className="p-6 flex justify-center bg-gradient-to-b from-transparent to-muted/20">
          <img
            src={imageUrl}
            alt={description}
            className="max-w-full max-h-[60vh] rounded-2xl shadow-strong object-contain"
          />
        </div>

        {/* Description */}
        <div className="p-4 border-t border-border/30">
          <p className="text-sm text-muted-foreground text-center">{description}</p>
        </div>
      </div>
    </div>
  );
};
