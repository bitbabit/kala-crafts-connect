import { useState } from 'react';
import { Search, MessageCircle, Phone, Mail, Clock, ChevronRight, Package, CreditCard, Truck, RotateCcw, Settings, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';

const Help = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const helpCategories = [
    {
      id: 'orders',
      title: 'Orders & Shipping',
      icon: Package,
      description: 'Track orders, delivery info, and shipping policies',
      articles: 15
    },
    {
      id: 'payments',
      title: 'Payments & Billing',
      icon: CreditCard,
      description: 'Payment methods, billing issues, and refunds',
      articles: 12
    },
    {
      id: 'products',
      title: 'Products & Customization',
      icon: Settings,
      description: 'Product details, customization options, and sizing',
      articles: 18
    },
    {
      id: 'returns',
      title: 'Returns & Exchanges',
      icon: RotateCcw,
      description: 'Return policies, exchange process, and refunds',
      articles: 8
    },
    {
      id: 'account',
      title: 'Account & Profile',
      icon: Star,
      description: 'Account settings, profile management, and security',
      articles: 10
    },
    {
      id: 'delivery',
      title: 'Delivery & Tracking',
      icon: Truck,
      description: 'Delivery options, tracking orders, and delivery issues',
      articles: 14
    }
  ];

  const popularFaqs = [
    {
      question: "How long does it take to receive my custom order?",
      answer: "Custom orders typically take 10-15 business days to complete, depending on the complexity of the design. Ready-made items are usually shipped within 2-3 business days. You'll receive regular updates about your order's progress via email and SMS."
    },
    {
      question: "What is your return and exchange policy?",
      answer: "We offer a 7-day return policy for ready-made items in original condition with tags attached. Custom orders can only be returned if there's a manufacturing defect. Exchanges are available for size issues within 7 days of delivery. Return shipping is free for defective items."
    },
    {
      question: "How do I track my order?",
      answer: "Once your order is shipped, you'll receive a tracking number via email and SMS. You can track your order on our website by visiting the 'My Orders' section in your account, or by entering the tracking number on our tracking page."
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept all major credit/debit cards (Visa, MasterCard, RuPay), UPI payments (Google Pay, PhonePe, Paytm), net banking, and cash on delivery (COD) for orders above ₹500. All payments are secured with 256-bit SSL encryption."
    },
    {
      question: "How do I know which size to order?",
      answer: "Each product page includes a detailed size guide with measurements. For custom orders, our artisans will contact you for precise measurements. We also offer virtual consultations to help you choose the right size and fit."
    },
    {
      question: "Can I modify or cancel my order after placing it?",
      answer: "Orders can be modified or cancelled within 2 hours of placing for ready-made items. For custom orders, modifications are possible within 24 hours before production begins. Once production starts, only minor adjustments may be possible."
    },
    {
      question: "Do you ship internationally?",
      answer: "Currently, we ship within India only. We're working on expanding to international markets. Please subscribe to our newsletter to be notified when international shipping becomes available."
    },
    {
      question: "How do I care for my ethnic wear?",
      answer: "Care instructions vary by fabric and embellishment. Most silk items should be dry cleaned, while cotton items can be hand washed with mild detergent. Detailed care instructions are included with each order and available on product pages."
    }
  ];

  const contactOptions = [
    {
      title: "Live Chat",
      description: "Chat with our support team",
      availability: "Available 24/7",
      icon: MessageCircle,
      action: "Start Chat"
    },
    {
      title: "Phone Support",
      description: "+91 98765 43210",
      availability: "Mon-Sat, 9 AM - 9 PM",
      icon: Phone,
      action: "Call Now"
    },
    {
      title: "Email Support",
      description: "support@kalacrafts.com",
      availability: "Response within 24 hours",
      icon: Mail,
      action: "Send Email"
    }
  ];

  const filteredFaqs = popularFaqs.filter(faq =>
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-4">
            How can we help you?
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Find answers to your questions or get in touch with our support team
          </p>
          
          {/* Search Bar */}
          <div className="max-w-2xl mx-auto relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground h-5 w-5" />
            <Input
              placeholder="Search for help articles, FAQs, or topics..."
              className="pl-12 py-6 text-lg rounded-full border-2 focus:border-primary"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Help Categories */}
        <div className="mb-16">
          <h2 className="text-2xl font-semibold text-foreground mb-8 text-center">
            Browse by Category
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {helpCategories.map((category) => (
              <Card key={category.id} className="hover:shadow-md transition-all duration-200 cursor-pointer group">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                        <category.icon className="h-6 w-6 text-primary" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
                        {category.title}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        {category.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary" className="text-xs">
                          {category.articles} articles
                        </Badge>
                        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Popular FAQs */}
        <div className="mb-16">
          <h2 className="text-2xl font-semibold text-foreground mb-8 text-center">
            Frequently Asked Questions
          </h2>
          <div className="max-w-4xl mx-auto">
            <Accordion type="single" collapsible className="space-y-4">
              {filteredFaqs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`} className="border border-border rounded-lg px-6">
                  <AccordionTrigger className="text-left hover:no-underline py-6">
                    <span className="font-medium">{faq.question}</span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-6 text-muted-foreground leading-relaxed">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            
            {filteredFaqs.length === 0 && searchQuery && (
              <div className="text-center py-12">
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  No results found
                </h3>
                <p className="text-muted-foreground mb-4">
                  We couldn't find any FAQs matching "{searchQuery}"
                </p>
                <Button onClick={() => setSearchQuery('')}>
                  Clear Search
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Contact Support */}
        <div className="mb-16">
          <h2 className="text-2xl font-semibold text-foreground mb-8 text-center">
            Still need help? Contact our support team
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {contactOptions.map((option, index) => (
              <Card key={index} className="text-center hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <option.icon className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">
                    {option.title}
                  </h3>
                  <p className="text-muted-foreground mb-2">
                    {option.description}
                  </p>
                  <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground mb-4">
                    <Clock className="h-3 w-3" />
                    <span>{option.availability}</span>
                  </div>
                  <Button className="w-full">
                    {option.action}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="text-center p-6 hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.location.href = '/orders'}>
            <Package className="h-8 w-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold mb-2">Track Your Order</h3>
            <p className="text-sm text-muted-foreground">Check the status of your recent orders</p>
          </Card>
          
          <Card className="text-center p-6 hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.location.href = '/returns'}>
            <RotateCcw className="h-8 w-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold mb-2">Start a Return</h3>
            <p className="text-sm text-muted-foreground">Easy returns within 7 days</p>
          </Card>
          
          <Card className="text-center p-6 hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.location.href = '/account'}>
            <Star className="h-8 w-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold mb-2">Manage Account</h3>
            <p className="text-sm text-muted-foreground">Update your profile and preferences</p>
          </Card>
          
          <Card className="text-center p-6 hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.location.href = '/contact'}>
            <MessageCircle className="h-8 w-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold mb-2">Contact Us</h3>
            <p className="text-sm text-muted-foreground">Get in touch with our team</p>
          </Card>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Help;
