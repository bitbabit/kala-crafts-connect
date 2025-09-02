import { useEffect, useState } from 'react';
import { CheckCircle, Package, Download, Star, ArrowRight, Home, Calendar, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import productLehenga from '@/assets/product-lehenga.jpg';
import productSherwani from '@/assets/product-sherwani.jpg';

const PaymentSuccess = () => {
  const [orderDetails] = useState({
    orderNumber: 'KC2024004',
    orderDate: new Date().toLocaleDateString(),
    total: 34300,
    estimatedDelivery: '2024-11-01',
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
    paymentMethod: 'Credit Card ending in 4567',
    shippingAddress: {
      name: 'Priya Sharma',
      address: '123 MG Road, Bandra West',
      city: 'Mumbai',
      pincode: '400050'
    }
  });

  const [showConfetti, setShowConfetti] = useState(true);

  useEffect(() => {
    // Hide confetti effect after 3 seconds
    const timer = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  const downloadInvoice = () => {
    // Here you would implement invoice download
    alert('Invoice download will start shortly');
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      {/* Success Animation Overlay */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div className="animate-bounce">
            <CheckCircle className="h-24 w-24 text-green-500" />
          </div>
        </div>
      )}
      
      <div className="max-w-4xl mx-auto px-4 py-16">
        {/* Success Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 dark:bg-green-900 rounded-full mb-6">
            <CheckCircle className="h-12 w-12 text-green-600 dark:text-green-400" />
          </div>
          <h1 className="text-4xl font-display font-bold text-foreground mb-4">
            Payment Successful!
          </h1>
          <p className="text-xl text-muted-foreground mb-2">
            Thank you for your order, {orderDetails.shippingAddress.name}
          </p>
          <p className="text-muted-foreground">
            Order #{orderDetails.orderNumber} has been confirmed
          </p>
        </div>

        {/* Order Summary */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Order Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Order Items */}
            <div className="space-y-4">
              {orderDetails.items.map((item) => (
                <div key={item.id} className="flex gap-4">
                  <div className="relative w-20 h-20 flex-shrink-0">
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
                    <h3 className="font-semibold text-foreground mb-1">
                      {item.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-1">{item.designer}</p>
                    <p className="text-sm text-muted-foreground">
                      Quantity: {item.quantity}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">₹{item.price.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>

            <Separator />

            {/* Order Total */}
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{orderDetails.total.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-green-600">Free</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-semibold">
                <span>Total Paid</span>
                <span>₹{orderDetails.total.toLocaleString()}</span>
              </div>
            </div>

            <Separator />

            {/* Payment & Delivery Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-2">Payment Information</h4>
                <p className="text-sm text-muted-foreground mb-1">
                  Payment Method: {orderDetails.paymentMethod}
                </p>
                <p className="text-sm text-muted-foreground">
                  Transaction Date: {orderDetails.orderDate}
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Delivery Information</h4>
                <p className="text-sm text-muted-foreground mb-1">
                  {orderDetails.shippingAddress.name}
                </p>
                <p className="text-sm text-muted-foreground mb-1">
                  {orderDetails.shippingAddress.address}
                </p>
                <p className="text-sm text-muted-foreground">
                  {orderDetails.shippingAddress.city} - {orderDetails.shippingAddress.pincode}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* What's Next */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>What happens next?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="flex items-center justify-center w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex-shrink-0">
                  <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">1</span>
                </div>
                <div>
                  <h4 className="font-semibold">Order Confirmation</h4>
                  <p className="text-sm text-muted-foreground">
                    You'll receive an email confirmation with your order details within 30 minutes.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-4">
                <div className="flex items-center justify-center w-8 h-8 bg-yellow-100 dark:bg-yellow-900 rounded-full flex-shrink-0">
                  <span className="text-sm font-semibold text-yellow-600 dark:text-yellow-400">2</span>
                </div>
                <div>
                  <h4 className="font-semibold">Order Processing</h4>
                  <p className="text-sm text-muted-foreground">
                    Our artisans will carefully prepare your order. Custom items may take 10-15 days.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-4">
                <div className="flex items-center justify-center w-8 h-8 bg-green-100 dark:bg-green-900 rounded-full flex-shrink-0">
                  <span className="text-sm font-semibold text-green-600 dark:text-green-400">3</span>
                </div>
                <div>
                  <h4 className="font-semibold">Shipping & Delivery</h4>
                  <p className="text-sm text-muted-foreground">
                    Expected delivery by {new Date(orderDetails.estimatedDelivery).toLocaleDateString()}.
                    You'll receive tracking information once shipped.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Button onClick={downloadInvoice} className="w-full">
            <Download className="h-4 w-4 mr-2" />
            Download Invoice
          </Button>
          
          <Button variant="outline" onClick={() => window.location.href = '/orders'} className="w-full">
            <Package className="h-4 w-4 mr-2" />
            Track Order
          </Button>
          
          <Button variant="outline" onClick={() => window.location.href = '/products'} className="w-full">
            <ArrowRight className="h-4 w-4 mr-2" />
            Continue Shopping
          </Button>
          
          <Button variant="outline" onClick={() => window.location.href = '/'} className="w-full">
            <Home className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
        </div>

        {/* Additional Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="text-center p-6 hover:shadow-md transition-shadow">
            <Calendar className="h-8 w-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold mb-2">Estimated Delivery</h3>
            <p className="text-sm text-muted-foreground">
              {new Date(orderDetails.estimatedDelivery).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
          </Card>
          
          <Card className="text-center p-6 hover:shadow-md transition-shadow">
            <Star className="h-8 w-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold mb-2">Share Your Experience</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Help other customers by reviewing your purchase
            </p>
            <Button size="sm" variant="outline">
              Write Review Later
            </Button>
          </Card>
          
          <Card className="text-center p-6 hover:shadow-md transition-shadow">
            <Truck className="h-8 w-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold mb-2">Free Returns</h3>
            <p className="text-sm text-muted-foreground">
              Easy returns within 7 days of delivery if you're not satisfied
            </p>
          </Card>
        </div>

        {/* Contact Support */}
        <Card className="mt-8">
          <CardContent className="p-6 text-center">
            <h3 className="text-lg font-semibold mb-2">Need Help?</h3>
            <p className="text-muted-foreground mb-4">
              Our customer support team is here to help with any questions about your order.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button variant="outline" onClick={() => window.location.href = '/contact'}>
                Contact Support
              </Button>
              <Button variant="outline" onClick={() => window.location.href = '/help'}>
                View Help Center
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Footer />
    </div>
  );
};

export default PaymentSuccess;
