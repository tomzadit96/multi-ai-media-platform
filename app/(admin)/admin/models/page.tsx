'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings, Plus, Edit, Trash2, ToggleLeft, ToggleRight, Image as ImageIcon, Video } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AIModel {
  id: string;
  name: string;
  description: string;
  replicateModelId: string;
  type: 'text-to-image' | 'text-to-video' | 'image-to-video';
  costPerGeneration: string;
  isActive: boolean;
  maxInputLength?: number;
  settings?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export default function ModelsPage() {
  const [models, setModels] = useState<AIModel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState<AIModel | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    replicateModelId: '',
    type: 'text-to-image' as const,
    costPerGeneration: '',
    isActive: true,
    maxInputLength: '',
    settings: '',
  });

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    setIsLoading(true);
    try {
      // In a real implementation, you would fetch from an admin API
      // For now, we'll use the existing models API
      const response = await fetch('/api/models');
      if (response.ok) {
        const data = await response.json();
        setModels(data.models);
      }
    } catch (error) {
      console.error('Failed to load models:', error);
      toast({
        title: 'Error',
        description: 'Failed to load models',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (model: AIModel) => {
    setSelectedModel(model);
    setFormData({
      name: model.name,
      description: model.description,
      replicateModelId: model.replicateModelId,
      type: model.type,
      costPerGeneration: model.costPerGeneration,
      isActive: model.isActive,
      maxInputLength: model.maxInputLength?.toString() || '',
      settings: model.settings ? JSON.stringify(model.settings, null, 2) : '',
    });
    setIsEditing(true);
  };

  const handleCreate = () => {
    setSelectedModel(null);
    setFormData({
      name: '',
      description: '',
      replicateModelId: '',
      type: 'text-to-image',
      costPerGeneration: '',
      isActive: true,
      maxInputLength: '',
      settings: '',
    });
    setIsCreating(true);
  };

  const handleSave = async () => {
    try {
      const modelData = {
        ...formData,
        costPerGeneration: parseFloat(formData.costPerGeneration),
        maxInputLength: formData.maxInputLength ? parseInt(formData.maxInputLength) : undefined,
        settings: formData.settings ? JSON.parse(formData.settings) : undefined,
      };

      if (isEditing && selectedModel) {
        // Update existing model
        setModels(prev => prev.map(model =>
          model.id === selectedModel.id
            ? { ...model, ...modelData, updatedAt: new Date().toISOString() }
            : model
        ));
        toast({
          title: 'Model Updated',
          description: `${modelData.name} has been updated successfully`,
        });
      } else {
        // Create new model
        const newModel: AIModel = {
          id: `model-${Date.now()}`,
          ...modelData,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setModels(prev => [...prev, newModel]);
        toast({
          title: 'Model Created',
          description: `${modelData.name} has been created successfully`,
        });
      }

      setIsEditing(false);
      setIsCreating(false);
      setSelectedModel(null);
    } catch (error) {
      console.error('Failed to save model:', error);
      toast({
        title: 'Error',
        description: 'Failed to save model. Please check your input.',
        variant: 'destructive',
      });
    }
  };

  const handleToggleActive = async (model: AIModel) => {
    try {
      setModels(prev => prev.map(m =>
        m.id === model.id
          ? { ...m, isActive: !m.isActive, updatedAt: new Date().toISOString() }
          : m
      ));

      toast({
        title: 'Model Updated',
        description: `${model.name} is now ${!model.isActive ? 'active' : 'inactive'}`,
      });
    } catch (error) {
      console.error('Failed to toggle model:', error);
      toast({
        title: 'Error',
        description: 'Failed to update model status',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (model: AIModel) => {
    if (!confirm(`Are you sure you want to delete ${model.name}? This action cannot be undone.`)) {
      return;
    }

    try {
      setModels(prev => prev.filter(m => m.id !== model.id));
      toast({
        title: 'Model Deleted',
        description: `${model.name} has been deleted`,
      });
    } catch (error) {
      console.error('Failed to delete model:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete model',
        variant: 'destructive',
      });
    }
  };

  const getModelIcon = (type: string) => {
    switch (type) {
      case 'text-to-image':
        return <ImageIcon className="h-4 w-4" />;
      case 'text-to-video':
      case 'image-to-video':
        return <Video className="h-4 w-4" />;
      default:
        return <Settings className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-64 bg-muted rounded"></div>
          <div className="h-96 bg-muted rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Settings className="h-8 w-8" />
            AI Models Management
          </h1>
          <p className="text-muted-foreground">Manage AI models and pricing</p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Add Model
        </Button>
      </div>

      {/* Models Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Models</CardTitle>
          <CardDescription>
            Manage AI models available on the platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          {models.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Replicate Model ID</TableHead>
                    <TableHead>Cost</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {models.map((model) => (
                    <TableRow key={model.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{model.name}</div>
                          <div className="text-sm text-muted-foreground max-w-xs truncate">
                            {model.description}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getModelIcon(model.type)}
                          <span className="capitalize">{model.type.replace('-', ' ')}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-sm bg-muted px-2 py-1 rounded">
                          {model.replicateModelId}
                        </code>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">{model.costPerGeneration}</span> credits
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={model.isActive}
                            onCheckedChange={() => handleToggleActive(model)}
                          />
                          <Badge variant={model.isActive ? 'default' : 'secondary'}>
                            {model.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(model.createdAt)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(model)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(model)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Models Found</h3>
              <p className="text-muted-foreground mb-4">
                No AI models have been configured yet
              </p>
              <Button onClick={handleCreate}>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Model
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit/Create Dialog */}
      <Dialog open={isEditing || isCreating} onOpenChange={(open) => {
        if (!open) {
          setIsEditing(false);
          setIsCreating(false);
          setSelectedModel(null);
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {isEditing ? 'Edit Model' : 'Create New Model'}
            </DialogTitle>
            <DialogDescription>
              {isEditing ? 'Update the AI model configuration' : 'Add a new AI model to the platform'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Model name"
                />
              </div>
              <div>
                <Label htmlFor="type">Type</Label>
                <Select value={formData.type} onValueChange={(value: any) => setFormData(prev => ({ ...prev, type: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text-to-image">Text to Image</SelectItem>
                    <SelectItem value="text-to-video">Text to Video</SelectItem>
                    <SelectItem value="image-to-video">Image to Video</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Model description"
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="replicateModelId">Replicate Model ID</Label>
              <Input
                id="replicateModelId"
                value={formData.replicateModelId}
                onChange={(e) => setFormData(prev => ({ ...prev, replicateModelId: e.target.value }))}
                placeholder="owner/model-name:version"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="costPerGeneration">Cost per Generation (credits)</Label>
                <Input
                  id="costPerGeneration"
                  type="number"
                  step="0.01"
                  value={formData.costPerGeneration}
                  onChange={(e) => setFormData(prev => ({ ...prev, costPerGeneration: e.target.value }))}
                  placeholder="1.00"
                />
              </div>
              <div>
                <Label htmlFor="maxInputLength">Max Input Length (optional)</Label>
                <Input
                  id="maxInputLength"
                  type="number"
                  value={formData.maxInputLength}
                  onChange={(e) => setFormData(prev => ({ ...prev, maxInputLength: e.target.value }))}
                  placeholder="500"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="settings">Settings (JSON, optional)</Label>
              <Textarea
                id="settings"
                value={formData.settings}
                onChange={(e) => setFormData(prev => ({ ...prev, settings: e.target.value }))}
                placeholder='{"width": 1024, "height": 1024}'
                rows={4}
                className="font-mono text-sm"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
              />
              <Label htmlFor="isActive">Model is active</Label>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleSave} className="flex-1">
                {isEditing ? 'Update Model' : 'Create Model'}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditing(false);
                  setIsCreating(false);
                  setSelectedModel(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}