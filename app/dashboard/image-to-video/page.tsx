'use client';

import { useState, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Video, Download, RefreshCw, Settings, Upload, Image as ImageIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface GenerationResult {
  generationId: string;
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  outputUrl?: string;
  error?: string;
  cost: string;
  remainingCredits: string;
}

interface ModelState {
  id: string;
  name: string;
  description: string;
  costPerGeneration: string;
}

export default function ImageToVideoPage() {
  const [imageUrl, setImageUrl] = useState('');
  const [frames, setFrames] = useState([25]);
  const [fps, setFps] = useState([6]);
  const [motionBucketId, setMotionBucketId] = useState([127]);
  const [condAug, setCondAug] = useState([0.02]);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentGeneration, setCurrentGeneration] = useState<GenerationResult | null>(null);
  const [models, setModels] = useState<ModelState[]>([]);
  const [userCredits, setUserCredits] = useState<string>('0.00');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Load available models and user credits on component mount
  useState(() => {
    loadModels();
    loadUserCredits();
  });

  const loadModels = async () => {
    try {
      const response = await fetch('/api/models?type=image-to-video');
      if (response.ok) {
        const data = await response.json();
        setModels(data.models);
        if (data.models.length > 0) {
          setSelectedModel(data.models[0].id);
        }
      }
    } catch (error) {
      console.error('Failed to load models:', error);
    }
  };

  const loadUserCredits = async () => {
    try {
      const response = await fetch('/api/credits');
      if (response.ok) {
        const data = await response.json();
        setUserCredits(data.balance);
      }
    } catch (error) {
      console.error('Failed to load user credits:', error);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid File',
        description: 'Please upload an image file',
        variant: 'destructive',
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      toast({
        title: 'File Too Large',
        description: 'Please upload an image smaller than 10MB',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Create a temporary URL for the image
      // In a real implementation, you would upload to a cloud storage service
      const tempUrl = URL.createObjectURL(file);
      setImageUrl(tempUrl);

      toast({
        title: 'Image Uploaded',
        description: 'Your image has been uploaded successfully',
      });
    } catch (error) {
      console.error('Failed to upload image:', error);
      toast({
        title: 'Upload Failed',
        description: 'Failed to upload image. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleGenerate = async () => {
    if (!imageUrl.trim()) {
      toast({
        title: 'Error',
        description: 'Please provide an image URL or upload an image',
        variant: 'destructive',
      });
      return;
    }

    const selectedModelData = models.find(m => m.id === selectedModel);
    if (!selectedModelData) {
      toast({
        title: 'Error',
        description: 'Please select a model',
        variant: 'destructive',
      });
      return;
    }

    if (parseFloat(userCredits) < parseFloat(selectedModelData.costPerGeneration)) {
      toast({
        title: 'Insufficient Credits',
        description: `You need ${selectedModelData.costPerGeneration} credits to generate a video`,
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    setCurrentGeneration(null);

    try {
      const response = await fetch('/api/generate/image-to-video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image_url: imageUrl,
          num_frames: frames[0],
          fps: fps[0],
          motion_bucket_id: motionBucketId[0],
          cond_aug: condAug[0],
          modelId: selectedModel || undefined,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setCurrentGeneration(data);
        setUserCredits(data.remainingCredits);

        // Start polling for job status
        pollJobStatus(data.jobId, data.generationId);

        toast({
          title: 'Generation Started',
          description: 'Your video is being generated... This may take a few minutes.',
        });
      } else {
        throw new Error(data.error || 'Generation failed');
      }
    } catch (error) {
      console.error('Generation failed:', error);
      toast({
        title: 'Generation Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const pollJobStatus = useCallback(async (jobId: string, generationId: string) => {
    const poll = async () => {
      try {
        const response = await fetch(`/api/jobs/${jobId}`);
        if (response.ok) {
          const data = await response.json();

          setCurrentGeneration(prev => prev ? { ...prev, ...data } : null);

          if (data.status === 'completed') {
            toast({
              title: 'Generation Complete',
              description: 'Your video has been generated successfully!',
            });
            loadUserCredits(); // Refresh credits
          } else if (data.status === 'failed') {
            toast({
              title: 'Generation Failed',
              description: data.error || 'Video generation failed',
              variant: 'destructive',
            });
          } else {
            // Continue polling
            setTimeout(poll, 3000); // Poll less frequently for videos
          }
        }
      } catch (error) {
        console.error('Error polling job status:', error);
      }
    };

    // Start polling after a brief delay
    setTimeout(poll, 3000);
  }, [toast]);

  const handleDownload = () => {
    if (currentGeneration?.outputUrl) {
      const link = document.createElement('a');
      link.href = currentGeneration.outputUrl;
      link.download = `generated-video-${currentGeneration.generationId}.mp4`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleCancel = async () => {
    if (currentGeneration?.jobId) {
      try {
        const response = await fetch(`/api/jobs/${currentGeneration.jobId}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          setCurrentGeneration(null);
          toast({
            title: 'Generation Cancelled',
            description: 'The generation has been cancelled',
          });
        }
      } catch (error) {
        console.error('Failed to cancel generation:', error);
      }
    }
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Image to Video</h1>
          <p className="text-muted-foreground">Generate animated videos from static images</p>
        </div>
        <div className="text-right">
          <div className="text-sm text-muted-foreground">Available Credits</div>
          <div className="text-2xl font-bold text-primary">{userCredits}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Generation Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Video className="h-5 w-5" />
              Create Video
            </CardTitle>
            <CardDescription>
              Upload an image to animate it into a video
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Model Selection */}
            <div className="space-y-2">
              <Label>AI Model</Label>
              <div className="grid grid-cols-1 gap-2">
                {models.map((model) => (
                  <div
                    key={model.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedModel === model.id
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/50'
                    }`}
                    onClick={() => setSelectedModel(model.id)}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium">{model.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {model.description}
                        </div>
                      </div>
                      <Badge variant="secondary">{model.costPerGeneration} credits</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Source Image</Label>
              <div
                className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                  isDragging ? 'border-primary bg-primary/10' : 'border-border'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                {imageUrl ? (
                  <div className="space-y-4">
                    <img
                      src={imageUrl}
                      alt="Source image"
                      className="max-w-full max-h-48 mx-auto rounded-lg"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      Change Image
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <ImageIcon className="h-12 w-12 text-muted-foreground mx-auto" />
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Drag and drop an image here, or click to browse
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Supports: JPG, PNG, GIF (Max 10MB)
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      Select Image
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Or Image URL */}
            <div className="space-y-2">
              <Label htmlFor="imageUrl">Or Image URL</Label>
              <Input
                id="imageUrl"
                placeholder="https://example.com/image.jpg"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>

            {/* Advanced Settings */}
            <div className="space-y-4">
              <Button
                variant="ghost"
                className="w-full justify-between"
                onClick={() => setShowAdvanced(!showAdvanced)}
              >
                <span className="flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Advanced Settings
                </span>
                <RefreshCw className={`h-4 w-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
              </Button>

              {showAdvanced && (
                <div className="space-y-4 p-4 border rounded-lg">
                  {/* Frames */}
                  <div className="space-y-2">
                    <Label>Number of Frames: {frames[0]}</Label>
                    <Slider
                      value={frames}
                      onValueChange={setFrames}
                      max={60}
                      min={1}
                      step={1}
                    />
                  </div>

                  {/* FPS */}
                  <div className="space-y-2">
                    <Label>Frame Rate: {fps[0]} fps</Label>
                    <Slider
                      value={fps}
                      onValueChange={setFps}
                      max={30}
                      min={1}
                      step={1}
                    />
                  </div>

                  {/* Motion Bucket ID */}
                  <div className="space-y-2">
                    <Label>Motion Intensity: {motionBucketId[0]}</Label>
                    <Slider
                      value={motionBucketId}
                      onValueChange={setMotionBucketId}
                      max={255}
                      min={1}
                      step={1}
                    />
                    <p className="text-xs text-muted-foreground">
                      Higher values create more dramatic motion
                    </p>
                  </div>

                  {/* Condition Augmentation */}
                  <div className="space-y-2">
                    <Label>Flexibility: {condAug[0]}</Label>
                    <Slider
                      value={condAug}
                      onValueChange={setCondAug}
                      max={1}
                      min={0}
                      step={0.01}
                    />
                    <p className="text-xs text-muted-foreground">
                      Higher values allow more creative interpretation
                    </p>
                  </div>

                  <div className="text-sm text-muted-foreground">
                    Duration: ~{(frames[0] / fps[0]).toFixed(1)} seconds
                  </div>
                </div>
              )}
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !imageUrl.trim()}
              className="w-full"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                'Generate Video'
              )}
            </Button>

            <Alert>
              <Video className="h-4 w-4" />
              <AlertDescription>
                Video generation typically takes 2-5 minutes. The model will animate your image with realistic motion.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        {/* Result Display */}
        <Card>
          <CardHeader>
            <CardTitle>Result</CardTitle>
            <CardDescription>
              Your generated video will appear here
            </CardDescription>
          </CardHeader>
          <CardContent>
            {currentGeneration ? (
              <div className="space-y-4">
                {/* Status Badge */}
                <div className="flex items-center justify-between">
                  <Badge
                    variant={
                      currentGeneration.status === 'completed'
                        ? 'default'
                        : currentGeneration.status === 'failed'
                        ? 'destructive'
                        : 'secondary'
                    }
                  >
                    {currentGeneration.status}
                  </Badge>
                  <div className="text-sm text-muted-foreground">
                    Cost: {currentGeneration.cost} credits
                  </div>
                </div>

                {/* Progress for processing jobs */}
                {(currentGeneration.status === 'pending' || currentGeneration.status === 'processing') && (
                  <div className="space-y-2">
                    <Progress value={currentGeneration.status === 'processing' ? 50 : 25} />
                    <p className="text-sm text-muted-foreground text-center">
                      {currentGeneration.status === 'pending' ? 'Starting generation...' : 'Processing... This may take several minutes.'}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCancel}
                      className="w-full"
                    >
                      Cancel Generation
                    </Button>
                  </div>
                )}

                {/* Completed Video */}
                {currentGeneration.status === 'completed' && currentGeneration.outputUrl && (
                  <div className="space-y-4">
                    <div className="relative">
                      <video
                        src={currentGeneration.outputUrl}
                        controls
                        className="w-full rounded-lg border"
                        preload="metadata"
                      >
                        Your browser does not support the video tag.
                      </video>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleDownload} className="flex-1">
                        <Download className="mr-2 h-4 w-4" />
                        Download
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setCurrentGeneration(null)}
                      >
                        Generate New
                      </Button>
                    </div>
                  </div>
                )}

                {/* Error Display */}
                {currentGeneration.status === 'failed' && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      {currentGeneration.error || 'Generation failed. Please try again.'}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Video className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Video Generated Yet</h3>
                <p className="text-muted-foreground">
                  Upload an image and click Generate to create your first animated video
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}