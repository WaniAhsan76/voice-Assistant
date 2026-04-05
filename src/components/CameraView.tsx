import { useEffect, useRef, useState } from 'react';
import { FaceLandmarker, HandLandmarker, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Camera, X, Image as ImageIcon, Video } from 'lucide-react';
import { toast } from 'sonner';

interface CameraViewProps {
  onClose: () => void;
  shouldTakePhoto: boolean;
  shouldStartRecording: boolean;
  onPhotoTaken: () => void;
  onRecordingStarted: () => void;
}

export const CameraView = ({ 
  onClose, 
  shouldTakePhoto, 
  shouldStartRecording,
  onPhotoTaken,
  onRecordingStarted 
}: CameraViewProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  
  const [faceLandmarker, setFaceLandmarker] = useState<FaceLandmarker | null>(null);
  const [handLandmarker, setHandLandmarker] = useState<HandLandmarker | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [detections, setDetections] = useState({
    expression: 'Neutral',
    blinking: false,
    fingerCount: 0
  });

  // Initialize MediaPipe
  useEffect(() => {
    const initMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );

        const face = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'GPU'
          },
          runningMode: 'VIDEO',
          numFaces: 1
        });

        const hand = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU'
          },
          runningMode: 'VIDEO',
          numHands: 2
        });

        setFaceLandmarker(face);
        setHandLandmarker(hand);
      } catch (error) {
        console.error('Error initializing MediaPipe:', error);
        toast.error('Failed to initialize detection models');
      }
    };

    initMediaPipe();
  }, []);

  // Start webcam
  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 },
          audio: true
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          streamRef.current = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        toast.error('Failed to access camera');
      }
    };

    startCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Detection loop
  useEffect(() => {
    if (!videoRef.current || !canvasRef.current || !faceLandmarker || !handLandmarker) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrame: number;
    let lastVideoTime = -1;

    const detect = async () => {
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const currentTime = video.currentTime;
        if (currentTime !== lastVideoTime) {
          lastVideoTime = currentTime;

          // Detect face
          const faceResults = faceLandmarker.detectForVideo(video, performance.now());
          
          // Detect hands
          const handResults = handLandmarker.detectForVideo(video, performance.now());

          // Clear canvas
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Draw detections
          const drawingUtils = new DrawingUtils(ctx);

          // Analyze face
          let expression = 'Neutral';
          let blinking = false;

          if (faceResults.faceLandmarks && faceResults.faceLandmarks.length > 0) {
            const landmarks = faceResults.faceLandmarks[0];
            
            // Draw face landmarks
            drawingUtils.drawConnectors(
              landmarks,
              FaceLandmarker.FACE_LANDMARKS_TESSELATION,
              { color: '#C0C0C070', lineWidth: 1 }
            );

            // Detect blinking (Eye Aspect Ratio)
            const leftEyeTop = landmarks[159];
            const leftEyeBottom = landmarks[145];
            const leftEyeLeft = landmarks[33];
            const leftEyeRight = landmarks[133];

            const eyeHeight = Math.abs(leftEyeTop.y - leftEyeBottom.y);
            const eyeWidth = Math.abs(leftEyeLeft.x - leftEyeRight.x);
            const eyeAspectRatio = eyeHeight / eyeWidth;

            blinking = eyeAspectRatio < 0.15;

            // Detect expression (simplified)
            const mouthTop = landmarks[13];
            const mouthBottom = landmarks[14];
            const mouthOpen = Math.abs(mouthTop.y - mouthBottom.y);

            if (mouthOpen > 0.03) {
              expression = 'Smiling/Open Mouth';
            }
          }

          // Count fingers
          let fingerCount = 0;
          if (handResults.landmarks && handResults.landmarks.length > 0) {
            for (const landmarks of handResults.landmarks) {
              // Draw hand landmarks
              drawingUtils.drawConnectors(
                landmarks,
                HandLandmarker.HAND_CONNECTIONS,
                { color: '#00FF00', lineWidth: 2 }
              );
              drawingUtils.drawLandmarks(landmarks, {
                color: '#FF0000',
                lineWidth: 1
              });

              // Count extended fingers (simplified)
              const tips = [8, 12, 16, 20]; // Index, Middle, Ring, Pinky
              const pips = [6, 10, 14, 18];
              
              for (let i = 0; i < tips.length; i++) {
                if (landmarks[tips[i]].y < landmarks[pips[i]].y) {
                  fingerCount++;
                }
              }

              // Thumb
              if (landmarks[4].x < landmarks[3].x) {
                fingerCount++;
              }
            }
          }

          setDetections({ expression, blinking, fingerCount });
        }
      }

      animationFrame = requestAnimationFrame(detect);
    };

    video.addEventListener('loadeddata', detect);

    return () => {
      cancelAnimationFrame(animationFrame);
      video.removeEventListener('loadeddata', detect);
    };
  }, [faceLandmarker, handLandmarker]);

  // Handle photo capture
  useEffect(() => {
    if (shouldTakePhoto && canvasRef.current) {
      const canvas = canvasRef.current;
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `photo-${Date.now()}.png`;
          a.click();
          toast.success('Photo captured!');
        }
      });
      onPhotoTaken();
    }
  }, [shouldTakePhoto, onPhotoTaken]);

  // Handle recording
  useEffect(() => {
    if (shouldStartRecording && streamRef.current && !isRecording) {
      startRecording();
      onRecordingStarted();
    }
  }, [shouldStartRecording, isRecording, onRecordingStarted]);

  const startRecording = () => {
    if (!streamRef.current) return;

    recordedChunksRef.current = [];
    const mediaRecorder = new MediaRecorder(streamRef.current, {
      mimeType: 'video/webm'
    });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `recording-${Date.now()}.webm`;
      a.click();
      toast.success('Recording saved!');
    };

    mediaRecorder.start();
    mediaRecorderRef.current = mediaRecorder;
    setIsRecording(true);
    toast.success('Recording started');
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-background/95 z-50 flex items-center justify-center p-4">
      <Card className="relative w-full max-w-4xl p-6">
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-4 right-4"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            <h2 className="text-xl font-semibold">Camera View</h2>
          </div>

          <div className="relative bg-black rounded-lg overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-auto"
            />
            <canvas
              ref={canvasRef}
              className="absolute top-0 left-0 w-full h-full"
            />
          </div>

          <div className="grid grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
            <div>
              <p className="text-sm text-muted-foreground">Expression</p>
              <p className="font-semibold">{detections.expression}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Eye Status</p>
              <p className="font-semibold">{detections.blinking ? '😑 Blinking' : '👁️ Open'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Fingers Count</p>
              <p className="font-semibold text-2xl">{detections.fingerCount}</p>
            </div>
          </div>

          <div className="flex gap-2">
            {isRecording ? (
              <Button onClick={stopRecording} variant="destructive" className="flex-1">
                <Video className="h-4 w-4 mr-2" />
                Stop Recording
              </Button>
            ) : (
              <>
                <Button onClick={startRecording} className="flex-1">
                  <Video className="h-4 w-4 mr-2" />
                  Start Recording
                </Button>
                <Button 
                  onClick={() => {
                    if (canvasRef.current) {
                      canvasRef.current.toBlob((blob) => {
                        if (blob) {
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `photo-${Date.now()}.png`;
                          a.click();
                          toast.success('Photo captured!');
                        }
                      });
                    }
                  }}
                  variant="secondary"
                  className="flex-1"
                >
                  <ImageIcon className="h-4 w-4 mr-2" />
                  Take Photo
                </Button>
              </>
            )}
          </div>

          <p className="text-sm text-muted-foreground text-center">
            Say "take photo" or "start recording" to use voice commands
          </p>
        </div>
      </Card>
    </div>
  );
};
