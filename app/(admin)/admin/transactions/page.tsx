'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { CreditCard, TrendingUp, TrendingDown, DollarSign, Filter, Search, Calendar } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Transaction {
  id: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  amount: string;
  type: 'credit_purchase' | 'credit_usage' | 'credit_refund';
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  description: string;
  stripePaymentId?: string;
  stripeCheckoutId?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

interface TransactionsResponse {
  transactions: Transaction[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  stats: {
    totalRevenue: number;
    totalPurchases: number;
    totalUsage: number;
    pendingTransactions: number;
  };
}

export default function TransactionsPage() {
  const [transactionsData, setTransactionsData] = useState<TransactionsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    type: '',
    status: '',
    userId: '',
    search: '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const { toast } = useToast();

  useEffect(() => {
    loadTransactions();
  }, [currentPage, filters]);

  const loadTransactions = async () => {
    setIsLoading(true);
    try {
      // In a real implementation, you would fetch from an admin API
      // For now, we'll use mock data
      const mockTransactions: Transaction[] = [
        {
          id: '1',
          user: {
            id: '1',
            name: 'John Doe',
            email: 'john.doe@example.com',
          },
          amount: '50.00',
          type: 'credit_purchase',
          status: 'completed',
          description: 'Purchase of 50 credits',
          stripePaymentId: 'pi_1234567890',
          stripeCheckoutId: 'cs_1234567890',
          createdAt: '2024-01-15T10:30:00Z',
          updatedAt: '2024-01-15T10:30:00Z',
          completedAt: '2024-01-15T10:32:00Z',
        },
        {
          id: '2',
          user: {
            id: '2',
            name: 'Jane Smith',
            email: 'jane.smith@example.com',
          },
          amount: '-1.00',
          type: 'credit_usage',
          status: 'completed',
          description: 'Text to image generation',
          createdAt: '2024-01-15T11:00:00Z',
          updatedAt: '2024-01-15T11:00:00Z',
          completedAt: '2024-01-15T11:05:00Z',
        },
        {
          id: '3',
          user: {
            id: '3',
            name: 'Bob Johnson',
            email: 'bob.johnson@example.com',
          },
          amount: '100.00',
          type: 'credit_purchase',
          status: 'pending',
          description: 'Purchase of 100 credits',
          stripePaymentId: 'pi_0987654321',
          stripeCheckoutId: 'cs_0987654321',
          createdAt: '2024-01-15T12:00:00Z',
          updatedAt: '2024-01-15T12:00:00Z',
        },
      ];

      let filteredTransactions = mockTransactions;

      // Apply filters
      if (filters.type) {
        filteredTransactions = filteredTransactions.filter(t => t.type === filters.type);
      }
      if (filters.status) {
        filteredTransactions = filteredTransactions.filter(t => t.status === filters.status);
      }
      if (filters.userId) {
        filteredTransactions = filteredTransactions.filter(t => t.user.id === filters.userId);
      }
      if (filters.search) {
        filteredTransactions = filteredTransactions.filter(t =>
          t.description.toLowerCase().includes(filters.search.toLowerCase()) ||
          t.user.name.toLowerCase().includes(filters.search.toLowerCase()) ||
          t.user.email.toLowerCase().includes(filters.search.toLowerCase())
        );
      }

      // Calculate stats
      const stats = {
        totalRevenue: filteredTransactions
          .filter(t => t.type === 'credit_purchase' && t.status === 'completed')
          .reduce((sum, t) => sum + parseFloat(t.amount), 0),
        totalPurchases: filteredTransactions
          .filter(t => t.type === 'credit_purchase' && t.status === 'completed')
          .length,
        totalUsage: filteredTransactions
          .filter(t => t.type === 'credit_usage' && t.status === 'completed')
          .reduce((sum, t) => sum + Math.abs(parseFloat(t.amount)), 0),
        pendingTransactions: filteredTransactions
          .filter(t => t.status === 'pending')
          .length,
      };

      setTransactionsData({
        transactions: filteredTransactions,
        pagination: {
          page: currentPage,
          limit: 10,
          total: filteredTransactions.length,
          pages: Math.ceil(filteredTransactions.length / 10),
          hasNext: false,
          hasPrev: false,
        },
        stats,
      });
    } catch (error) {
      console.error('Failed to load transactions:', error);
      toast({
        title: 'Error',
        description: 'Failed to load transactions',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'credit_purchase':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'credit_usage':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      case 'credit_refund':
        return <CreditCard className="h-4 w-4 text-blue-600" />;
      default:
        return <DollarSign className="h-4 w-4" />;
    }
  };

  const getTypeBadge = (type: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      credit_purchase: 'default',
      credit_usage: 'destructive',
      credit_refund: 'secondary',
    };

    const labels: Record<string, string> = {
      credit_purchase: 'Purchase',
      credit_usage: 'Usage',
      credit_refund: 'Refund',
    };

    return (
      <Badge variant={variants[type] || 'secondary'}>
        {labels[type] || type}
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      completed: 'default',
      pending: 'secondary',
      failed: 'destructive',
      cancelled: 'outline',
    };

    return (
      <Badge variant={variants[status] || 'secondary'}>
        {status}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-64 bg-muted rounded"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-muted rounded-lg"></div>
            ))}
          </div>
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
            <CreditCard className="h-8 w-8" />
            Transaction Management
          </h1>
          <p className="text-muted-foreground">View and manage credit transactions</p>
        </div>
      </div>

      {/* Stats Cards */}
      {transactionsData && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ${transactionsData.stats.totalRevenue.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">
                From {transactionsData.stats.totalPurchases} purchases
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Credits Used</CardTitle>
              <TrendingDown className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {transactionsData.stats.totalUsage}
              </div>
              <p className="text-xs text-muted-foreground">
                Total credits consumed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Purchases</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{transactionsData.stats.totalPurchases}</div>
              <p className="text-xs text-muted-foreground">
                Completed purchases
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {transactionsData.stats.pendingTransactions}
              </div>
              <p className="text-xs text-muted-foreground">
                Pending transactions
              </p>
            </CardContent>
          </Card>
        </div>
      )}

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
                  <SelectItem value="credit_purchase">Purchase</SelectItem>
                  <SelectItem value="credit_usage">Usage</SelectItem>
                  <SelectItem value="credit_refund">Refund</SelectItem>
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
                  placeholder="Search transactions..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="flex items-end">
              <Button onClick={loadTransactions} variant="outline">
                Apply Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Transactions</CardTitle>
          <CardDescription>
            {transactionsData && `Showing ${transactionsData.transactions.length} of ${transactionsData.pagination.total} transactions`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactionsData?.transactions && transactionsData.transactions.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment ID</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Completed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactionsData.transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{transaction.user.name}</div>
                          <div className="text-sm text-muted-foreground">{transaction.user.email}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getTypeIcon(transaction.type)}
                          {getTypeBadge(transaction.type)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className={`font-medium ${
                          transaction.type === 'credit_purchase' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {transaction.type === 'credit_purchase' ? '+' : '-'}
                          ${Math.abs(parseFloat(transaction.amount)).toFixed(2)}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <div className="truncate">
                          {transaction.description}
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(transaction.status)}
                      </TableCell>
                      <TableCell>
                        {transaction.stripePaymentId ? (
                          <code className="text-xs bg-muted px-2 py-1 rounded">
                            {transaction.stripePaymentId.substring(0, 10)}...
                          </code>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(transaction.createdAt)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {transaction.completedAt ? formatDate(transaction.completedAt) : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Transactions Found</h3>
              <p className="text-muted-foreground">
                {Object.values(filters).some(v => v) ? 'Try adjusting your filters' : 'No transactions have been recorded yet'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}