'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Users, Search, CreditCard, MoreHorizontal, Calendar, Mail } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string;
  createdAt: string;
  updatedAt: string;
  credits: {
    balance: string;
    totalEarned: string;
    totalSpent: string;
  };
  generationCount: number;
}

interface UserResponse {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export default function UsersPage() {
  const [usersData, setUsersData] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [creditAdjustment, setCreditAdjustment] = useState('');
  const [isAdjustingCredits, setIsAdjustingCredits] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadUsers();
  }, [searchQuery]);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      // In a real implementation, you would fetch from an admin API
      // For now, we'll use mock data
      const mockUsers: User[] = [
        {
          id: '1',
          name: 'John Doe',
          email: 'john.doe@example.com',
          emailVerified: true,
          createdAt: '2024-01-15T10:30:00Z',
          updatedAt: '2024-01-15T10:30:00Z',
          credits: {
            balance: '25.50',
            totalEarned: '100.00',
            totalSpent: '74.50',
          },
          generationCount: 47,
        },
        {
          id: '2',
          name: 'Jane Smith',
          email: 'jane.smith@example.com',
          emailVerified: true,
          createdAt: '2024-01-20T14:22:00Z',
          updatedAt: '2024-01-20T14:22:00Z',
          credits: {
            balance: '0.00',
            totalEarned: '50.00',
            totalSpent: '50.00',
          },
          generationCount: 23,
        },
      ];

      let filteredUsers = mockUsers;
      if (searchQuery) {
        filteredUsers = mockUsers.filter(user =>
          user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.email.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }

      setUsersData({
        users: filteredUsers,
        pagination: {
          page: 1,
          limit: 10,
          total: filteredUsers.length,
          pages: 1,
          hasNext: false,
          hasPrev: false,
        },
      });
    } catch (error) {
      console.error('Failed to load users:', error);
      toast({
        title: 'Error',
        description: 'Failed to load users',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreditAdjustment = async () => {
    if (!selectedUser || !creditAdjustment) return;

    setIsAdjustingCredits(true);
    try {
      // In a real implementation, you would call an admin API
      // For now, we'll simulate the adjustment
      const adjustment = parseFloat(creditAdjustment);

      setUsersData(prev => prev ? {
        ...prev,
        users: prev.users.map(user =>
          user.id === selectedUser.id
            ? {
                ...user,
                credits: {
                  balance: `${parseFloat(user.credits.balance) + adjustment}`,
                  totalEarned: adjustment > 0
                    ? `${parseFloat(user.credits.totalEarned) + adjustment}`
                    : user.credits.totalEarned,
                  totalSpent: user.credits.totalSpent,
                }
              }
            : user
        )
      } : null);

      toast({
        title: 'Credits Adjusted',
        description: `${adjustment > 0 ? 'Added' : 'Removed'} ${Math.abs(adjustment)} credits for ${selectedUser.name}`,
      });

      setCreditAdjustment('');
      setSelectedUser(null);
    } catch (error) {
      console.error('Failed to adjust credits:', error);
      toast({
        title: 'Error',
        description: 'Failed to adjust credits',
        variant: 'destructive',
      });
    } finally {
      setIsAdjustingCredits(false);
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
            <Users className="h-8 w-8" />
            User Management
          </h1>
          <p className="text-muted-foreground">Manage user accounts and credits</p>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>
            {usersData && `Showing ${usersData.users.length} of ${usersData.pagination.total} users`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {usersData?.users && usersData.users.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead>Generations</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {usersData.users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium">
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium">{user.name}</div>
                            <div className="flex items-center gap-1">
                              {user.emailVerified && (
                                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              )}
                              <div className="text-sm text-muted-foreground">
                                {user.emailVerified ? 'Verified' : 'Not verified'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          {user.email}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="font-medium">{user.credits.balance} credits</div>
                          <div className="text-xs text-muted-foreground">
                            Earned: {user.credits.totalEarned} | Spent: {user.credits.totalSpent}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{user.generationCount}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          {formatDate(user.createdAt)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedUser(user)}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle className="flex items-center gap-2">
                                <CreditCard className="h-5 w-5" />
                                Adjust Credits for {selectedUser?.name}
                              </DialogTitle>
                              <DialogDescription>
                                Add or remove credits from this user account
                              </DialogDescription>
                            </DialogHeader>
                            {selectedUser && (
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <Label>Current Balance</Label>
                                    <div className="text-lg font-medium">
                                      {selectedUser.credits.balance} credits
                                    </div>
                                  </div>
                                  <div>
                                    <Label>Total Spent</Label>
                                    <div className="text-lg font-medium">
                                      {selectedUser.credits.totalSpent} credits
                                    </div>
                                  </div>
                                </div>

                                <div>
                                  <Label htmlFor="adjustment">Credit Adjustment</Label>
                                  <Input
                                    id="adjustment"
                                    type="number"
                                    placeholder="Enter amount (use - for removal)"
                                    value={creditAdjustment}
                                    onChange={(e) => setCreditAdjustment(e.target.value)}
                                  />
                                  <p className="text-xs text-muted-foreground mt-1">
                                    Use positive numbers to add credits, negative numbers to remove credits
                                  </p>
                                </div>

                                <div className="flex gap-2">
                                  <Button
                                    onClick={handleCreditAdjustment}
                                    disabled={!creditAdjustment || isAdjustingCredits}
                                    className="flex-1"
                                  >
                                    {isAdjustingCredits ? 'Processing...' : 'Adjust Credits'}
                                  </Button>
                                  <Button
                                    variant="outline"
                                    onClick={() => {
                                      setSelectedUser(null);
                                      setCreditAdjustment('');
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Users Found</h3>
              <p className="text-muted-foreground">
                {searchQuery ? 'Try adjusting your search terms' : 'No users have registered yet'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}