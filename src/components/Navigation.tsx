import { useState } from 'react';
import { Search, Heart, ShoppingBag, User, Menu, X, MapPin, Globe, HelpCircle, Package, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

const searchResults = [
  { id: 1, title: "Banarasi Silk Saree", category: "Women's Ethnic", price: "₹12,500", trending: true },
  { id: 2, title: "Designer Lehenga", category: "Bridal Wear", price: "₹25,000", trending: false },
  { id: 3, title: "Kundan Jewelry Set", category: "Jewelry", price: "₹8,500", trending: true },
  { id: 4, title: "Block Print Kurta", category: "Men's Traditional", price: "₹2,800", trending: false },
  { id: 5, title: "Chikankari Dupatta", category: "Accessories", price: "₹1,500", trending: true },
];

export const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);

  return (
    <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      {/* Top utility bar */}
      <div className="bg-gradient-subtle py-2 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-sm">
          <div className="flex items-center gap-6">
            <button className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
              <MapPin className="h-4 w-4" />
              Mumbai
            </button>
            <button className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
              <Globe className="h-4 w-4" />
              English
            </button>
          </div>
          <div className="flex items-center gap-4">
            <button className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
              <HelpCircle className="h-4 w-4" />
              Help
            </button>
            <button className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
              <Package className="h-4 w-4" />
              Orders
            </button>
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <div className="py-4 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            <a href="/" className="text-decoration-none">
              <h1 className="text-2xl font-display font-bold bg-gradient-jewel bg-clip-text text-transparent hover:scale-105 transition-transform cursor-pointer">
                Kala Crafts
              </h1>
            </a>
          </div>

          {/* Search bar - hidden on mobile */}
          <div className="hidden md:flex max-w-2xl mx-8">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search for ethnic wear, jewelry, designers..."
                className="pl-10 py-3 rounded-full border-2 focus:border-primary"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchResults(e.target.value.length > 0);
                }}
                onFocus={() => setShowSearchResults(searchQuery.length > 0)}
                onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
              />
              
              {/* Search Results Dropdown */}
              {showSearchResults && (
                <div className="absolute top-full left-0 right-0 mt-2 z-50">
                  <Card className="shadow-lg border-2">
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                          <TrendingUp className="h-4 w-4" />
                          <span>Popular searches</span>
                        </div>
                        {searchResults.filter(item => 
                          item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.category.toLowerCase().includes(searchQuery.toLowerCase())
                        ).slice(0, 5).map((item) => (
                          <div key={item.id} className="flex items-center justify-between p-2 hover:bg-muted rounded-lg cursor-pointer">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-sm">{item.title}</span>
                                {item.trending && (
                                  <Badge variant="secondary" className="text-xs">Trending</Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">{item.category}</p>
                            </div>
                            <span className="text-sm font-semibold text-primary">{item.price}</span>
                          </div>
                        ))}
                        <div className="pt-2 border-t">
                          <button className="text-sm text-primary hover:underline w-full text-left">
                            View all results for "{searchQuery}"
                          </button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </div>

          {/* Navigation links - hidden on mobile */}
            <nav className="hidden lg:flex items-center gap-8">
              <a href="/products" className="text-foreground hover:text-primary font-medium transition-colors">
                Designers
              </a>
              <a href="/products?category=women" className="text-foreground hover:text-primary font-medium transition-colors">
                Women
              </a>
              <a href="/products?category=men" className="text-foreground hover:text-primary font-medium transition-colors">
                Men
              </a>
              <a href="/products?category=jewelry" className="text-foreground hover:text-primary font-medium transition-colors">
                Jewelry
              </a>
              <a href="/product/1/customize" className="text-foreground hover:text-primary font-medium transition-colors">
                Custom
              </a>
            </nav>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <Button variant="outline" className="hidden lg:flex text-sm px-3 py-2">
              Sell on Kala Crafts
            </Button>
            
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="relative hover:bg-muted rounded-full" onClick={() => window.location.href = '/wishlist'}>
                <Heart className="h-5 w-5 text-foreground" />
                <Badge className="absolute -top-1 -right-1 h-4 w-4 p-0 text-xs bg-ruby text-white rounded-full flex items-center justify-center">
                  3
                </Badge>
              </Button>
              
              <Button variant="ghost" size="icon" className="relative hover:bg-muted rounded-full" onClick={() => window.location.href = '/cart'}>
                <ShoppingBag className="h-5 w-5 text-foreground" />
                <Badge className="absolute -top-1 -right-1 h-4 w-4 p-0 text-xs bg-ruby text-white rounded-full flex items-center justify-center">
                  2
                </Badge>
              </Button>
              
              <Button variant="ghost" size="icon" className="hover:bg-muted rounded-full" onClick={() => window.location.href = '/account'}>
                <User className="h-5 w-5 text-foreground" />
              </Button>
              
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile search - shown when menu is open */}
        {isMenuOpen && (
          <div className="md:hidden mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search ethnic wear, jewelry..."
                className="pl-10 py-3 rounded-full"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchResults(e.target.value.length > 0);
                }}
                onFocus={() => setShowSearchResults(searchQuery.length > 0)}
                onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
              />
              
              {/* Mobile Search Results */}
              {showSearchResults && (
                <div className="absolute top-full left-0 right-0 mt-2 z-50">
                  <Card className="shadow-lg">
                    <CardContent className="p-3">
                      <div className="space-y-2">
                        {searchResults.filter(item => 
                          item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.category.toLowerCase().includes(searchQuery.toLowerCase())
                        ).slice(0, 3).map((item) => (
                          <div key={item.id} className="flex items-center justify-between p-2 hover:bg-muted rounded cursor-pointer">
                            <div>
                              <span className="font-medium text-sm">{item.title}</span>
                              <p className="text-xs text-muted-foreground">{item.category}</p>
                            </div>
                            <span className="text-sm font-semibold text-primary">{item.price}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-border pt-4">
            <nav className="flex flex-col gap-4">
              <a href="/products" className="text-foreground hover:text-primary font-medium">
                Designers
              </a>
              <a href="/products?category=women" className="text-foreground hover:text-primary font-medium">
                Women
              </a>
              <a href="/products?category=men" className="text-foreground hover:text-primary font-medium">
                Men
              </a>
              <a href="/products?category=jewelry" className="text-foreground hover:text-primary font-medium">
                Jewelry
              </a>
              <a href="/product/1/customize" className="text-foreground hover:text-primary font-medium">
                Custom
              </a>
              <Button variant="outline" className="w-full mt-4">
                Sell on Kala Crafts
              </Button>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
};