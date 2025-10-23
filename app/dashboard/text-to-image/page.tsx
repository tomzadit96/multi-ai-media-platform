'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, ImageIcon, Download, RefreshCw, Settings } from 'lucide-react';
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

export default function TextToImagePage() {
  const [prompt, setPrompt] = useState('');
  const [width, setWidth] = useState([1024]);
  const [height, setHeight] = useState([1024]);
  const [steps, setSteps] = useState([20]);
  const [guidance, setGuidance] = useState([7.5]);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentGeneration, setCurrentGeneration] = useState<GenerationResult | null>(null);
  const [models, setModels] = useState<ModelState[]>([]);
  const [userCredits, setUserCredits] = useState<string>('0.00');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const { toast } = useToast();

  // Load available models and user credits on component mount
  useState(() => {
    loadModels();
    loadUserCredits();
  });

  const loadModels = async () => {
    try {
      const response = await fetch('/api/models?type=text-to-image');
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

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a prompt',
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
        description: `You need ${selectedModelData.costPerGeneration} credits to generate an image`,
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    setCurrentGeneration(null);

    try {
      const response = await fetch('/api/generate/text-to-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          width: width[0],
          height: height[0],
          num_inference_steps: steps[0],
          guidance_scale: guidance[0],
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
          description: 'Your image is being generated...',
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
              description: 'Your image has been generated successfully!',
            });
            loadUserCredits(); // Refresh credits
          } else if (data.status === 'failed') {
            toast({
              title: 'Generation Failed',
              description: data.error || 'Image generation failed',
              variant: 'destructive',
            });
          } else {
            // Continue polling
            setTimeout(poll, 2000);
          }
        }
      } catch (error) {
        console.error('Error polling job status:', error);
      }
    };

    // Start polling after a brief delay
    setTimeout(poll, 2000);
  }, [toast]);

  const handleDownload = () => {
    if (currentGeneration?.outputUrl) {
      const link = document.createElement('a');
      link.href = currentGeneration.outputUrl;
      link.download = `generated-image-${currentGeneration.generationId}.png`;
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
          <h1 className="text-3xl font-bold">Text to Image</h1>
          <p className="text-muted-foreground">Generate stunning images from text descriptions</p>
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
              <ImageIcon className="h-5 w-5" />
              Create Image
            </CardTitle>
            <CardDescription>
              Describe the image you want to generate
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

            {/* Prompt */}
            <div className="space-y-2">
              <Label htmlFor="prompt">Prompt</Label>
              <Textarea
                id="prompt"
                placeholder="Describe the image you want to generate..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                maxLength={1000}
              />
              <div className="text-sm text-muted-foreground text-right">
                {prompt.length}/1000
              </div>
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
                  {/* Dimensions */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Width: {width[0]}px</Label>
                      <Slider
                        value={width}
                        onValueChange={setWidth}
                        max={2048}
                        min={64}
                        step={64}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Height: {height[0]}px</Label>
                      <Slider
                        value={height}
                        onValueChange={setHeight}
                        max={2048}
                        min={64}
                        step={64}
                      />
                    </div>
                  </div>

                  {/* Inference Steps */}
                  <div className="space-y-2">
                    <Label>Inference Steps: {steps[0]}</Label>
                    <Slider
                      value={steps}
                      onValueChange={setSteps}
                      max={100}
                      min={1}
                      step={1}
                    />
                  </div>

                  {/* Guidance Scale */}
                  <div className="space-y-2">
                    <Label>Guidance Scale: {guidance[0]}</Label>
                    <Slider
                      value={guidance}
                      onValueChange={setGuidance}
                      max={20}
                      min={1}
                      step={0.5}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim()}
              className="w-full"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                'Generate Image'
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Result Display */}
        <Card>
          <CardHeader>
            <CardTitle>Result</CardTitle>
            <CardDescription>
              Your generated image will appear here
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
                      {currentGeneration.status === 'pending' ? 'Starting generation...' : 'Processing...'}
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

                {/* Completed Image */}
                {currentGeneration.status === 'completed' && currentGeneration.outputUrl && (
                  <div className="space-y-4">
                    <div className="relative">
                      <img
                        src={currentGeneration.outputUrl}
                        alt="Generated image"
                        className="w-full rounded-lg border"
                      />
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
                <ImageIcon className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Image Generated Yet</h3>
                <p className="text-muted-foreground">
                  Enter a prompt and click Generate to create your first image
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}