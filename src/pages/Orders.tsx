import { useState } from 'react';
import { Package, Truck, CheckCircle, Clock, RefreshCw, Star, Download, MessageCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import productLehenga from '@/assets/product-lehenga.jpg';
import productSherwani from '@/assets/product-sherwani.jpg';
import productSaree from '@/assets/product-saree.jpg';

interface Order {
  id: string;
  orderNumber: string;
  date: string;
  status: 'processing' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  total: number;
  items: {
    id: number;
    name: string;
    designer: string;
    image: string;
    price: number;
    quantity: number;
    isCustom: boolean;
  }[];
  shippingAddress: {
    name: string;
    address: string;
    city: string;
    pincode: string;
  };
  expectedDelivery?: string;
  trackingNumber?: string;
  estimatedDays?: number;
}

const Orders = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const [orders] = useState<Order[]>([
    {
      id: '1',
      orderNumber: 'KC2024001',
      date: '2024-10-15',
      status: 'delivered',
      total: 34200,
      items: [
        {
          id: 1,
          name: "Royal Ruby Lehenga with Mirror Work",
          designer: "Jaipur Craft House",
          image: productLehenga,
          price: 18500,
          quantity: 1,
          isCustom: false
        },
        {
          id: 2,
          name: "Custom Sapphire Silk Sherwani",
          designer: "Delhi Couture", 
          image: productSherwani,
          price: 15800,
          quantity: 1,
          isCustom: true
        }
      ],
      shippingAddress: {
        name: "Priya Sharma",
        address: "123 MG Road, Bandra West",
        city: "Mumbai",
        pincode: "400050"
      },
      trackingNumber: "KC789456123"
    },
    {
      id: '2',
      orderNumber: 'KC2024002',
      date: '2024-10-20',
      status: 'shipped',
      total: 30400,
      items: [
        {
          id: 3,
          name: "Handwoven Banarasi Silk Saree",
          designer: "Varanasi Weavers",
          image: productSaree,
          price: 15200,
          quantity: 2,
          isCustom: false
        }
      ],
      shippingAddress: {
        name: "Priya Sharma",
        address: "123 MG Road, Bandra West",
        city: "Mumbai", 
        pincode: "400050"
      },
      expectedDelivery: '2024-10-25',
      trackingNumber: "KC789456124",
      estimatedDays: 2
    },
    {
      id: '3',
      orderNumber: 'KC2024003',
      date: '2024-10-22',
      status: 'processing',
      total: 12800,
      items: [
        {
          id: 4,
          name: "Custom Gold Embroidered Lehenga",
          designer: "Delhi Couture",
          image: productLehenga,
          price: 12800,
          quantity: 1,
          isCustom: true
        }
      ],
      shippingAddress: {
        name: "Priya Sharma",
        address: "123 MG Road, Bandra West",
        city: "Mumbai",
        pincode: "400050"
      },
      estimatedDays: 12
    }
  ]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'processing':
        return <Clock className="h-4 w-4" />;
      case 'confirmed':
        return <CheckCircle className="h-4 w-4" />;
      case 'shipped':
        return <Truck className="h-4 w-4" />;
      case 'delivered':
        return <Package className="h-4 w-4" />;
      case 'cancelled':
        return <RefreshCw className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'processing':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'shipped':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
      case 'delivered':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         order.items.some(item => item.name.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (activeTab === 'all') return matchesSearch;
    return matchesSearch && order.status === activeTab;
  });

  const orderCounts = {
    all: orders.length,
    processing: orders.filter(o => o.status === 'processing').length,
    shipped: orders.filter(o => o.status === 'shipped').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    cancelled: orders.filter(o => o.status === 'cancelled').length,
  };

  const trackOrder = (orderNumber: string, trackingNumber?: string) => {
    window.location.href = `/order-tracking/${orderNumber}`;
  };

  const downloadInvoice = (orderNumber: string) => {
    // Here you would implement invoice download
    alert(`Downloading invoice for order ${orderNumber}`);
  };

  const reorderItems = (order: Order) => {
    // Here you would add items to cart
    alert(`Adding ${order.items.length} items to cart`);
  };

  const writeReview = (itemId: number) => {
    window.location.href = `/review/${itemId}`;
  };

  if (orders.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        
        <div className="max-w-4xl mx-auto px-4 py-16 text-center">
          <div className="mb-8">
            <Package className="h-24 w-24 text-muted-foreground mx-auto mb-4" />
            <h1 className="text-3xl font-display font-bold text-foreground mb-2">
              No Orders Yet
            </h1>
            <p className="text-muted-foreground mb-8">
              When you place your first order, it will appear here
            </p>
            <Button size="lg" onClick={() => window.location.href = '/products'}>
              Start Shopping
            </Button>
          </div>
        </div>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-2">
            My Orders
          </h1>
          <p className="text-muted-foreground">
            Track and manage your orders
          </p>
        </div>

        {/* Search */}
        <div className="mb-6">
          <Input
            placeholder="Search orders by order number or product name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-md"
          />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:grid-cols-5">
            <TabsTrigger value="all" className="relative">
              All Orders
              {orderCounts.all > 0 && (
                <Badge className="ml-2 h-5 w-5 p-0 text-xs">{orderCounts.all}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="processing" className="relative">
              Processing
              {orderCounts.processing > 0 && (
                <Badge className="ml-2 h-5 w-5 p-0 text-xs">{orderCounts.processing}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="shipped" className="relative">
              Shipped
              {orderCounts.shipped > 0 && (
                <Badge className="ml-2 h-5 w-5 p-0 text-xs">{orderCounts.shipped}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="delivered" className="relative">
              Delivered
              {orderCounts.delivered > 0 && (
                <Badge className="ml-2 h-5 w-5 p-0 text-xs">{orderCounts.delivered}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="cancelled" className="relative">
              Cancelled
              {orderCounts.cancelled > 0 && (
                <Badge className="ml-2 h-5 w-5 p-0 text-xs">{orderCounts.cancelled}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-6">
            {filteredOrders.length === 0 ? (
              <div className="text-center py-12">
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  No orders found
                </h3>
                <p className="text-muted-foreground">
                  {searchTerm ? 'Try adjusting your search terms' : 'No orders in this category'}
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {filteredOrders.map((order) => (
                  <Card key={order.id}>
                    <CardHeader>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                          <CardTitle className="text-lg">Order #{order.orderNumber}</CardTitle>
                          <p className="text-sm text-muted-foreground">
                            Placed on {new Date(order.date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge className={`${getStatusColor(order.status)} flex items-center gap-1`}>
                            {getStatusIcon(order.status)}
                            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                          </Badge>
                          <span className="text-lg font-semibold">₹{order.total.toLocaleString()}</span>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent>
                      {/* Order Items */}
                      <div className="space-y-4 mb-6">
                        {order.items.map((item) => (
                          <div key={item.id} className="flex gap-4">
                            <div className="relative w-16 h-16 flex-shrink-0">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-full h-full object-cover rounded-lg"
                              />
                              {item.isCustom && (
                                <Badge className="absolute -top-2 -right-2 text-xs bg-gold text-charcoal">
                                  Custom
                                </Badge>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-foreground mb-1 line-clamp-1">
                                {item.name}
                              </h4>
                              <p className="text-sm text-muted-foreground mb-1">{item.designer}</p>
                              <p className="text-sm text-muted-foreground">
                                Qty: {item.quantity} × ₹{item.price.toLocaleString()}
                              </p>
                            </div>
                            
                            {/* Item Actions */}
                            {order.status === 'delivered' && (
                              <div className="flex flex-col gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => writeReview(item.id)}
                                >
                                  <Star className="h-3 w-3 mr-1" />
                                  Review
                                </Button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Delivery Information */}
                      {(order.expectedDelivery || order.estimatedDays) && (
                        <div className="bg-muted/30 rounded-lg p-4 mb-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Truck className="h-4 w-4 text-primary" />
                            <span className="font-medium">Delivery Information</span>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {order.expectedDelivery ? (
                              <p>Expected delivery: {new Date(order.expectedDelivery).toLocaleDateString()}</p>
                            ) : order.estimatedDays ? (
                              <p>Estimated delivery in {order.estimatedDays} days</p>
                            ) : null}
                            <p className="mt-1">
                              Delivering to: {order.shippingAddress.name}, {order.shippingAddress.address}, {order.shippingAddress.city} - {order.shippingAddress.pincode}
                            </p>
                          </div>
                        </div>
                      )}

                      <Separator className="my-4" />

                      {/* Order Actions */}
                      <div className="flex flex-wrap gap-3">
                        {order.trackingNumber && order.status !== 'delivered' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => trackOrder(order.orderNumber, order.trackingNumber)}
                          >
                            <Package className="h-3 w-3 mr-2" />
                            Track Order
                          </Button>
                        )}
                        
                        {order.status === 'delivered' && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => downloadInvoice(order.orderNumber)}
                            >
                              <Download className="h-3 w-3 mr-2" />
                              Download Invoice
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => reorderItems(order)}
                            >
                              <RefreshCw className="h-3 w-3 mr-2" />
                              Reorder
                            </Button>
                          </>
                        )}

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.location.href = `/order/${order.orderNumber}`}
                        >
                          View Details
                          <ArrowRight className="h-3 w-3 ml-2" />
                        </Button>

                        {order.status !== 'delivered' && order.status !== 'cancelled' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.location.href = '/contact'}
                          >
                            <MessageCircle className="h-3 w-3 mr-2" />
                            Need Help?
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-12">
          <Card className="text-center p-6 hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.location.href = '/products'}>
            <Package className="h-8 w-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold mb-2">Shop More</h3>
            <p className="text-sm text-muted-foreground">Discover new arrivals and trending pieces</p>
          </Card>
          
          <Card className="text-center p-6 hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.location.href = '/wishlist'}>
            <Star className="h-8 w-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold mb-2">Your Wishlist</h3>
            <p className="text-sm text-muted-foreground">Items you've saved for later</p>
          </Card>
          
          <Card className="text-center p-6 hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.location.href = '/help'}>
            <MessageCircle className="h-8 w-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold mb-2">Need Help?</h3>
            <p className="text-sm text-muted-foreground">Contact our customer support team</p>
          </Card>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Orders;
