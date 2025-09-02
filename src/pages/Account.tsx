import { useState } from 'react';
import { User, Package, Heart, MapPin, CreditCard, Settings, Bell, Shield, LogOut, Edit, Camera, Star, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';

const Account = () => {
  const [user, setUser] = useState({
    name: 'Priya Sharma',
    email: 'priya.sharma@email.com',
    phone: '+91 98765 43210',
    avatar: '',
    bio: 'Fashion enthusiast and lover of traditional Indian wear',
    memberSince: '2023-08-15',
    location: 'Mumbai, Maharashtra'
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editedUser, setEditedUser] = useState(user);
  const [notifications, setNotifications] = useState({
    orderUpdates: true,
    promotions: true,
    newsletter: false,
    customOrders: true
  });

  const stats = {
    totalOrders: 12,
    wishlistItems: 8,
    reviewsWritten: 5,
    loyaltyPoints: 2450
  };

  const recentActivity = [
    { type: 'order', description: 'Ordered Custom Sapphire Sherwani', date: '2 days ago', status: 'processing' },
    { type: 'review', description: 'Reviewed Ruby Lehenga', date: '1 week ago', rating: 5 },
    { type: 'wishlist', description: 'Added Banarasi Silk Saree to wishlist', date: '2 weeks ago' },
    { type: 'order', description: 'Received Kundan Jewelry Set', date: '3 weeks ago', status: 'delivered' }
  ];

  const handleSaveProfile = () => {
    setUser(editedUser);
    setIsEditing(false);
  };

  const handleNotificationChange = (key: string, value: boolean) => {
    setNotifications(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card>
              <CardContent className="p-6">
                {/* Profile Header */}
                <div className="text-center mb-6">
                  <div className="relative inline-block">
                    <Avatar className="h-20 w-20 mx-auto mb-3">
                      <AvatarImage src={user.avatar} />
                      <AvatarFallback className="text-lg">
                        {user.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <Button
                      size="sm"
                      variant="outline"
                      className="absolute -bottom-1 -right-1 h-8 w-8 p-0 rounded-full"
                    >
                      <Camera className="h-3 w-3" />
                    </Button>
                  </div>
                  <h2 className="text-xl font-semibold text-foreground">{user.name}</h2>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                  <Badge variant="outline" className="mt-2">
                    Member since {new Date(user.memberSince).getFullYear()}
                  </Badge>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">{stats.totalOrders}</div>
                    <div className="text-xs text-muted-foreground">Orders</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">{stats.wishlistItems}</div>
                    <div className="text-xs text-muted-foreground">Wishlist</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">{stats.reviewsWritten}</div>
                    <div className="text-xs text-muted-foreground">Reviews</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">{stats.loyaltyPoints}</div>
                    <div className="text-xs text-muted-foreground">Points</div>
                  </div>
                </div>

                <Separator className="mb-6" />

                {/* Quick Actions */}
                <div className="space-y-2">
                  <Button variant="ghost" className="w-full justify-start" onClick={() => window.location.href = '/orders'}>
                    <Package className="h-4 w-4 mr-3" />
                    My Orders
                  </Button>
                  <Button variant="ghost" className="w-full justify-start" onClick={() => window.location.href = '/wishlist'}>
                    <Heart className="h-4 w-4 mr-3" />
                    Wishlist
                  </Button>
                  <Button variant="ghost" className="w-full justify-start" onClick={() => window.location.href = '/addresses'}>
                    <MapPin className="h-4 w-4 mr-3" />
                    Addresses
                  </Button>
                  <Button variant="ghost" className="w-full justify-start" onClick={() => window.location.href = '/reviews'}>
                    <Star className="h-4 w-4 mr-3" />
                    My Reviews
                  </Button>
                </div>

                <Separator className="my-6" />

                <Button variant="outline" className="w-full text-red-600 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950">
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="profile">Profile</TabsTrigger>
                <TabsTrigger value="notifications">Notifications</TabsTrigger>
                <TabsTrigger value="security">Security</TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-6">
                {/* Welcome Message */}
                <Card>
                  <CardHeader>
                    <CardTitle>Welcome back, {user.name.split(' ')[0]}!</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground mb-4">
                      Here's what's happening with your account and recent activity.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Button variant="outline" onClick={() => window.location.href = '/products'}>
                        <ShoppingBag className="h-4 w-4 mr-2" />
                        Continue Shopping
                      </Button>
                      <Button variant="outline" onClick={() => window.location.href = '/orders'}>
                        <Package className="h-4 w-4 mr-2" />
                        Track Orders
                      </Button>
                      <Button variant="outline" onClick={() => window.location.href = '/wishlist'}>
                        <Heart className="h-4 w-4 mr-2" />
                        View Wishlist
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Recent Activity */}
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {recentActivity.map((activity, index) => (
                        <div key={index} className="flex items-start gap-4 p-3 rounded-lg hover:bg-muted/30 transition-colors">
                          <div className="flex-shrink-0 mt-1">
                            {activity.type === 'order' && <Package className="h-4 w-4 text-blue-500" />}
                            {activity.type === 'review' && <Star className="h-4 w-4 text-yellow-500" />}
                            {activity.type === 'wishlist' && <Heart className="h-4 w-4 text-red-500" />}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium">{activity.description}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-muted-foreground">{activity.date}</span>
                              {activity.status && (
                                <Badge 
                                  variant={activity.status === 'delivered' ? 'default' : 'secondary'}
                                  className="text-xs"
                                >
                                  {activity.status}
                                </Badge>
                              )}
                              {activity.rating && (
                                <div className="flex items-center gap-1">
                                  {[...Array(activity.rating)].map((_, i) => (
                                    <Star key={i} className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Loyalty Points */}
                <Card>
                  <CardHeader>
                    <CardTitle>Loyalty Points</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-2xl font-bold text-primary">{stats.loyaltyPoints} Points</p>
                        <p className="text-sm text-muted-foreground">
                          Worth ₹{Math.floor(stats.loyaltyPoints / 10)} in rewards
                        </p>
                      </div>
                      <Button>Redeem Points</Button>
                    </div>
                    <div className="bg-muted/30 rounded-lg p-4">
                      <p className="text-sm text-muted-foreground">
                        Earn 1 point for every ₹10 spent. Get 500 bonus points for writing reviews!
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Profile Tab */}
              <TabsContent value="profile" className="space-y-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Personal Information</CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => isEditing ? handleSaveProfile() : setIsEditing(true)}
                    >
                      <Edit className="h-3 w-3 mr-2" />
                      {isEditing ? 'Save' : 'Edit'}
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                          id="name"
                          value={isEditing ? editedUser.name : user.name}
                          onChange={(e) => setEditedUser(prev => ({ ...prev, name: e.target.value }))}
                          readOnly={!isEditing}
                        />
                      </div>
                      <div>
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={isEditing ? editedUser.email : user.email}
                          onChange={(e) => setEditedUser(prev => ({ ...prev, email: e.target.value }))}
                          readOnly={!isEditing}
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="phone">Phone</Label>
                        <Input
                          id="phone"
                          value={isEditing ? editedUser.phone : user.phone}
                          onChange={(e) => setEditedUser(prev => ({ ...prev, phone: e.target.value }))}
                          readOnly={!isEditing}
                        />
                      </div>
                      <div>
                        <Label htmlFor="location">Location</Label>
                        <Input
                          id="location"
                          value={isEditing ? editedUser.location : user.location}
                          onChange={(e) => setEditedUser(prev => ({ ...prev, location: e.target.value }))}
                          readOnly={!isEditing}
                        />
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="bio">Bio</Label>
                      <Textarea
                        id="bio"
                        value={isEditing ? editedUser.bio : user.bio}
                        onChange={(e) => setEditedUser(prev => ({ ...prev, bio: e.target.value }))}
                        readOnly={!isEditing}
                        rows={3}
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Notifications Tab */}
              <TabsContent value="notifications" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Notification Preferences</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium">Order Updates</div>
                        <div className="text-xs text-muted-foreground">
                          Get notified about order status changes
                        </div>
                      </div>
                      <Switch
                        checked={notifications.orderUpdates}
                        onCheckedChange={(checked) => handleNotificationChange('orderUpdates', checked)}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium">Promotions & Offers</div>
                        <div className="text-xs text-muted-foreground">
                          Receive notifications about sales and special offers
                        </div>
                      </div>
                      <Switch
                        checked={notifications.promotions}
                        onCheckedChange={(checked) => handleNotificationChange('promotions', checked)}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium">Newsletter</div>
                        <div className="text-xs text-muted-foreground">
                          Weekly newsletter with new collections and stories
                        </div>
                      </div>
                      <Switch
                        checked={notifications.newsletter}
                        onCheckedChange={(checked) => handleNotificationChange('newsletter', checked)}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium">Custom Order Updates</div>
                        <div className="text-xs text-muted-foreground">
                          Progress updates on your custom orders
                        </div>
                      </div>
                      <Switch
                        checked={notifications.customOrders}
                        onCheckedChange={(checked) => handleNotificationChange('customOrders', checked)}
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Security Tab */}
              <TabsContent value="security" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Security Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h4 className="font-medium mb-2">Password</h4>
                      <p className="text-sm text-muted-foreground mb-3">
                        Last changed 3 months ago
                      </p>
                      <Button variant="outline">Change Password</Button>
                    </div>
                    
                    <Separator />
                    
                    <div>
                      <h4 className="font-medium mb-2">Two-Factor Authentication</h4>
                      <p className="text-sm text-muted-foreground mb-3">
                        Add an extra layer of security to your account
                      </p>
                      <Button variant="outline">Enable 2FA</Button>
                    </div>
                    
                    <Separator />
                    
                    <div>
                      <h4 className="font-medium mb-2">Login Activity</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Last login: Mumbai, India</span>
                          <span className="text-muted-foreground">2 hours ago</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Previous: Delhi, India</span>
                          <span className="text-muted-foreground">3 days ago</span>
                        </div>
                      </div>
                      <Button variant="outline" className="mt-3">View All Activity</Button>
                    </div>
                    
                    <Separator />
                    
                    <div>
                      <h4 className="font-medium mb-2 text-red-600">Danger Zone</h4>
                      <p className="text-sm text-muted-foreground mb-3">
                        Once you delete your account, there is no going back
                      </p>
                      <Button variant="destructive">Delete Account</Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Account;
