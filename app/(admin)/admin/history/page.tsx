'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { History, Download, Eye, Filter, Search, Calendar, Image as ImageIcon, Video, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AdminGenerationHistory {
  id: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  model: {
    id: string;
    name: string;
    type: string;
  };
  input: {
    prompt?: string;
    fileUrl?: string;
  };
  output: {
    url?: string;
  };
  status: string;
  cost: string;
  error?: string;
  jobId: string;
  timestamps: {
    created: string;
    updated: string;
    completed?: string;
  };
}

interface AdminHistoryResponse {
  history: AdminGenerationHistory[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export default function AdminHistoryPage() {
  const [historyData, setHistoryData] = useState<AdminHistoryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    type: '',
    status: '',
    userId: '',
    search: '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<AdminGenerationHistory | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadHistory();
  }, [currentPage, filters]);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      // In a real implementation, you would fetch from an admin API
      // For now, we'll use mock data
      const mockHistory: AdminGenerationHistory[] = [
        {
          id: '1',
          user: {
            id: '1',
            name: 'John Doe',
            email: 'john.doe@example.com',
          },
          model: {
            id: '1',
            name: 'Stable Diffusion XL',
            type: 'text-to-image',
          },
          input: {
            prompt: 'A beautiful sunset over mountains',
          },
          output: {
            url: 'https://example.com/output1.jpg',
          },
          status: 'completed',
          cost: '1.00',
          jobId: 'job-123',
          timestamps: {
            created: '2024-01-15T10:30:00Z',
            updated: '2024-01-15T10:35:00Z',
            completed: '2024-01-15T10:35:00Z',
          },
        },
        {
          id: '2',
          user: {
            id: '2',
            name: 'Jane Smith',
            email: 'jane.smith@example.com',
          },
          model: {
            id: '2',
            name: 'ModelScope Text-to-Video',
            type: 'text-to-video',
          },
          input: {
            prompt: 'A cat playing with a ball',
          },
          output: {
            url: 'https://example.com/output2.mp4',
          },
          status: 'processing',
          cost: '3.00',
          jobId: 'job-124',
          timestamps: {
            created: '2024-01-15T11:00:00Z',
            updated: '2024-01-15T11:00:00Z',
          },
        },
      ];

      let filteredHistory = mockHistory;

      // Apply filters
      if (filters.type) {
        filteredHistory = filteredHistory.filter(item => item.model.type === filters.type);
      }
      if (filters.status) {
        filteredHistory = filteredHistory.filter(item => item.status === filters.status);
      }
      if (filters.userId) {
        filteredHistory = filteredHistory.filter(item => item.user.id === filters.userId);
      }
      if (filters.search) {
        filteredHistory = filteredHistory.filter(item =>
          item.input.prompt?.toLowerCase().includes(filters.search.toLowerCase()) ||
          item.user.name.toLowerCase().includes(filters.search.toLowerCase()) ||
          item.user.email.toLowerCase().includes(filters.search.toLowerCase())
        );
      }

      setHistoryData({
        history: filteredHistory,
        pagination: {
          page: currentPage,
          limit: 10,
          total: filteredHistory.length,
          pages: Math.ceil(filteredHistory.length / 10),
          hasNext: false,
          hasPrev: false,
        },
      });
    } catch (error) {
      console.error('Failed to load history:', error);
      toast({
        title: 'Error',
        description: 'Failed to load generation history',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = (item: AdminGenerationHistory) => {
    if (item.output.url) {
      const link = document.createElement('a');
      link.href = item.output.url;
      link.download = `${item.model.type.replace('-', '-')}-${item.id}.${item.model.type.includes('video') ? 'mp4' : 'png'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return '✅';
      case 'processing':
      case 'pending':
        return '⏳';
      case 'failed':
        return '❌';
      case 'cancelled':
        return '🚫';
      default:
        return '❓';
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      completed: 'default',
      pending: 'secondary',
      processing: 'secondary',
      failed: 'destructive',
      cancelled: 'outline',
    };

    return (
      <Badge variant={variants[status] || 'secondary'} className="flex items-center gap-1">
        <span>{getStatusIcon(status)}</span>
        {status}
      </Badge>
    );
  };

  const getModelIcon = (type: string) => {
    switch (type) {
      case 'text-to-image':
        return <ImageIcon className="h-4 w-4" />;
      case 'text-to-video':
      case 'image-to-video':
        return <Video className="h-4 w-4" />;
      default:
        return <History className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <History className="h-8 w-8" />
            Generation History
          </h1>
          <p className="text-muted-foreground">View all AI generations and their status</p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Type</label>
              <Select value={filters.type} onValueChange={(value) => setFilters(prev => ({ ...prev, type: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All types</SelectItem>
                  <SelectItem value="text-to-image">Text to Image</SelectItem>
                  <SelectItem value="text-to-video">Text to Video</SelectItem>
                  <SelectItem value="image-to-video">Image to Video</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Status</label>
              <Select value={filters.status} onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All statuses</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">User ID</label>
              <Input
                placeholder="User ID"
                value={filters.userId}
                onChange={(e) => setFilters(prev => ({ ...prev, userId: e.target.value }))}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search prompts or users..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="flex items-end">
              <Button onClick={loadHistory} variant="outline">
                Apply Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Generations</CardTitle>
          <CardDescription>
            {historyData && `Showing ${historyData.history.length} of ${historyData.pagination.total} generations`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Loading history...</span>
            </div>
          ) : historyData?.history && historyData.history.length > 0 ? (
            <div className="space-y-4">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead>Prompt</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Cost</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historyData.history.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{item.user.name}</div>
                            <div className="text-sm text-muted-foreground">{item.user.email}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getModelIcon(item.model.type)}
                            <span className="capitalize">{item.model.type.replace('-', ' ')}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{item.model.name}</div>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <div className="truncate">
                            {item.input.prompt || truncateText(item.input.fileUrl || '', 50)}
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(item.status)}
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">{item.cost}</span> credits
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(item.timestamps.created)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setSelectedItem(item)}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-4xl">
                                <DialogHeader>
                                  <DialogTitle className="flex items-center gap-2">
                                    {getModelIcon(item.model.type)}
                                    Generation Details
                                  </DialogTitle>
                                  <DialogDescription>
                                    View detailed information about this generation
                                  </DialogDescription>
                                </DialogHeader>
                                {selectedItem && (
                                  <div className="space-y-6">
                                    {/* User Info */}
                                    <div className="grid grid-cols-2 gap-4">
                                      <div>
                                        <label className="text-sm font-medium">User</label>
                                        <div className="mt-1">
                                          <div className="font-medium">{selectedItem.user.name}</div>
                                          <div className="text-sm text-muted-foreground">{selectedItem.user.email}</div>
                                        </div>
                                      </div>
                                      <div>
                                        <label className="text-sm font-medium">Model</label>
                                        <div className="mt-1">
                                          <div className="font-medium">{selectedItem.model.name}</div>
                                          <div className="text-sm text-muted-foreground capitalize">{selectedItem.model.type.replace('-', ' ')}</div>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Status and Cost */}
                                    <div className="grid grid-cols-2 gap-4">
                                      <div>
                                        <label className="text-sm font-medium">Status</label>
                                        <div className="mt-1">{getStatusBadge(selectedItem.status)}</div>
                                      </div>
                                      <div>
                                        <label className="text-sm font-medium">Cost</label>
                                        <div className="mt-1 font-medium">{selectedItem.cost} credits</div>
                                      </div>
                                    </div>

                                    {/* Input */}
                                    <div>
                                      <label className="text-sm font-medium">Input</label>
                                      <div className="mt-1 p-3 bg-muted rounded-md">
                                        {selectedItem.input.prompt || 'No prompt provided'}
                                      </div>
                                    </div>

                                    {/* Output */}
                                    {selectedItem.output.url && selectedItem.status === 'completed' && (
                                      <div>
                                        <label className="text-sm font-medium">Output</label>
                                        <div className="mt-2">
                                          {selectedItem.model.type.includes('video') ? (
                                            <video
                                              src={selectedItem.output.url}
                                              controls
                                              className="w-full max-h-96 rounded-lg border"
                                            />
                                          ) : (
                                            <img
                                              src={selectedItem.output.url}
                                              alt="Generated content"
                                              className="w-full max-h-96 object-contain rounded-lg border"
                                            />
                                          )}
                                        </div>
                                      </div>
                                    )}

                                    {/* Error */}
                                    {selectedItem.error && (
                                      <div>
                                        <label className="text-sm font-medium">Error</label>
                                        <div className="mt-1 p-3 bg-destructive/10 border border-destructive/20 rounded-md text-destructive">
                                          {selectedItem.error}
                                        </div>
                                      </div>
                                    )}

                                    {/* Timestamps */}
                                    <div className="grid grid-cols-3 gap-4 text-sm">
                                      <div>
                                        <label className="font-medium">Created</label>
                                        <div>{formatDate(selectedItem.timestamps.created)}</div>
                                      </div>
                                      <div>
                                        <label className="font-medium">Updated</label>
                                        <div>{formatDate(selectedItem.timestamps.updated)}</div>
                                      </div>
                                      {selectedItem.timestamps.completed && (
                                        <div>
                                          <label className="font-medium">Completed</label>
                                          <div>{formatDate(selectedItem.timestamps.completed)}</div>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </DialogContent>
                            </Dialog>

                            {item.output.url && item.status === 'completed' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDownload(item)}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {historyData.pagination.pages > 1 && (
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    Page {historyData.pagination.page} of {historyData.pagination.pages}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={!historyData.pagination.hasPrev}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => prev + 1)}
                      disabled={!historyData.pagination.hasNext}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Generations Found</h3>
              <p className="text-muted-foreground">
                {Object.values(filters).some(v => v) ? 'Try adjusting your filters' : 'No generations have been created yet'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}