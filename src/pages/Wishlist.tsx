import { useState } from 'react';
import { Heart, ShoppingBag, X, Star, Settings, Share2, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import productLehenga from '@/assets/product-lehenga.jpg';
import productSherwani from '@/assets/product-sherwani.jpg';
import productSaree from '@/assets/product-saree.jpg';
import productJhumka from '@/assets/product-jhumka.jpg';

interface WishlistItem {
  id: number;
  name: string;
  designer: string;
  image: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  category: string;
  isCustomizable: boolean;
  inStock: boolean;
  addedDate: string;
  badges?: string[];
}

const Wishlist = () => {
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([
    {
      id: 1,
      name: "Royal Ruby Lehenga with Mirror Work",
      designer: "Jaipur Craft House",
      image: productLehenga,
      price: 18500,
      originalPrice: 22000,
      rating: 4.8,
      reviewCount: 34,
      category: "Lehenga",
      isCustomizable: true,
      inStock: true,
      addedDate: "2024-10-01",
      badges: ["Bestseller", "Limited Edition"]
    },
    {
      id: 2,
      name: "Sapphire Silk Sherwani with Gold Buttons",
      designer: "Delhi Couture",
      image: productSherwani,
      price: 12800,
      rating: 4.7,
      reviewCount: 28,
      category: "Sherwani",
      isCustomizable: true,
      inStock: true,
      addedDate: "2024-09-28",
      badges: ["New Arrival"]
    },
    {
      id: 3,
      name: "Handwoven Banarasi Silk Saree",
      designer: "Varanasi Weavers",
      image: productSaree,
      price: 15200,
      originalPrice: 18000,
      rating: 4.9,
      reviewCount: 56,
      category: "Saree",
      isCustomizable: false,
      inStock: true,
      addedDate: "2024-09-25",
      badges: ["Heritage", "Handloom"]
    },
    {
      id: 4,
      name: "Kundan Jhumka with Pearl Drops",
      designer: "Heritage Jewels",
      image: productJhumka,
      price: 8900,
      rating: 4.6,
      reviewCount: 42,
      category: "Jewelry",
      isCustomizable: false,
      inStock: false,
      addedDate: "2024-09-20",
      badges: ["Trending"]
    }
  ]);

  const [sortBy, setSortBy] = useState('recent');
  const [activeCategory, setActiveCategory] = useState('all');

  const removeFromWishlist = (id: number) => {
    setWishlistItems(items => items.filter(item => item.id !== id));
  };

  const addToCart = (item: WishlistItem) => {
    // Here you would add to cart logic
    console.log('Adding to cart:', item);
    // Optionally remove from wishlist after adding to cart
    removeFromWishlist(item.id);
  };

  const shareWishlist = () => {
    // Here you would implement share functionality
    navigator.clipboard.writeText(window.location.href);
    alert('Wishlist link copied to clipboard!');
  };

  const filteredItems = wishlistItems.filter(item => {
    if (activeCategory === 'all') return true;
    return item.category.toLowerCase() === activeCategory;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    switch (sortBy) {
      case 'recent':
        return new Date(b.addedDate).getTime() - new Date(a.addedDate).getTime();
      case 'price-low':
        return a.price - b.price;
      case 'price-high':
        return b.price - a.price;
      case 'name':
        return a.name.localeCompare(b.name);
      default:
        return 0;
    }
  });

  const categories = ['all', 'lehenga', 'saree', 'sherwani', 'jewelry'];
  const categoryLabels = {
    all: 'All Items',
    lehenga: 'Lehengas',
    saree: 'Sarees', 
    sherwani: 'Sherwanis',
    jewelry: 'Jewelry'
  };

  if (wishlistItems.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        
        <div className="max-w-4xl mx-auto px-4 py-16 text-center">
          <div className="mb-8">
            <Heart className="h-24 w-24 text-muted-foreground mx-auto mb-4" />
            <h1 className="text-3xl font-display font-bold text-foreground mb-2">
              Your Wishlist is Empty
            </h1>
            <p className="text-muted-foreground mb-8">
              Save your favorite items to your wishlist and never lose track of what you love
            </p>
            <Button size="lg" onClick={() => window.location.href = '/products'}>
              Start Browsing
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
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-2">
                My Wishlist
              </h1>
              <p className="text-muted-foreground">
                {wishlistItems.length} item{wishlistItems.length !== 1 ? 's' : ''} saved
              </p>
            </div>
            <Button variant="outline" onClick={shareWishlist}>
              <Share2 className="h-4 w-4 mr-2" />
              Share Wishlist
            </Button>
          </div>

          {/* Filters and Sort */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            {/* Category Tabs */}
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <Button
                  key={category}
                  variant={activeCategory === category ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setActiveCategory(category)}
                >
                  {categoryLabels[category as keyof typeof categoryLabels]}
                </Button>
              ))}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Recently Added</SelectItem>
                  <SelectItem value="name">Name A-Z</SelectItem>
                  <SelectItem value="price-low">Price: Low to High</SelectItem>
                  <SelectItem value="price-high">Price: High to Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Wishlist Grid */}
        {sortedItems.length === 0 ? (
          <div className="text-center py-12">
            <h3 className="text-xl font-semibold text-foreground mb-2">
              No items in this category
            </h3>
            <p className="text-muted-foreground">
              Try selecting a different category or browse our collection
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {sortedItems.map((item) => (
              <Card key={item.id} className="group overflow-hidden hover:shadow-md transition-all duration-200">
                <div className="relative">
                  {/* Product Image */}
                  <div className="aspect-square overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  {/* Badges */}
                  {item.badges && item.badges.length > 0 && (
                    <Badge className="absolute top-3 left-3 text-xs px-2 py-1 bg-charcoal/80 text-white">
                      {item.badges[0]}
                    </Badge>
                  )}

                  {/* Stock Status */}
                  {!item.inStock && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <Badge variant="destructive">Out of Stock</Badge>
                    </div>
                  )}

                  {/* Remove Button */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-3 right-3 p-1 h-8 w-8 bg-white/80 hover:bg-white text-red-500 hover:text-red-600"
                    onClick={() => removeFromWishlist(item.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>

                  {/* Customizable Badge */}
                  {item.isCustomizable && (
                    <Badge className="absolute bottom-3 left-3 text-xs bg-gold/90 text-charcoal">
                      <Settings className="h-2 w-2 mr-1" />
                      Custom
                    </Badge>
                  )}
                </div>

                <CardContent className="p-4">
                  {/* Title */}
                  <h3 className="font-medium text-foreground text-sm mb-1 line-clamp-2 hover:text-primary transition-colors cursor-pointer">
                    <a href="/product/1">{item.name}</a>
                  </h3>

                  {/* Designer */}
                  <p className="text-xs text-muted-foreground mb-2">{item.designer}</p>

                  {/* Rating */}
                  <div className="flex items-center gap-1 mb-2">
                    <Star className="h-3 w-3 fill-gold text-gold" />
                    <span className="text-xs font-medium">{item.rating}</span>
                    <span className="text-xs text-muted-foreground">({item.reviewCount})</span>
                  </div>

                  {/* Price */}
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-sm font-semibold text-foreground">
                      ₹{item.price.toLocaleString()}
                    </span>
                    {item.originalPrice && (
                      <>
                        <span className="text-xs text-muted-foreground line-through">
                          ₹{item.originalPrice.toLocaleString()}
                        </span>
                        <Badge variant="secondary" className="text-xs">
                          {Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)}% off
                        </Badge>
                      </>
                    )}
                  </div>

                  {/* Added Date */}
                  <p className="text-xs text-muted-foreground mb-3">
                    Added {new Date(item.addedDate).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </p>

                  {/* Actions */}
                  <div className="space-y-2">
                    <Button
                      className="w-full"
                      size="sm"
                      onClick={() => addToCart(item)}
                      disabled={!item.inStock}
                    >
                      <ShoppingBag className="h-3 w-3 mr-2" />
                      {item.inStock ? 'Add to Cart' : 'Out of Stock'}
                    </Button>
                    
                    {item.isCustomizable && item.inStock && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => window.location.href = '/product/1/customize'}
                      >
                        <Settings className="h-3 w-3 mr-2" />
                        Customize
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Related Suggestions */}
        {sortedItems.length > 0 && (
          <div className="mt-16">
            <Card>
              <CardContent className="p-6 text-center">
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  Looking for Something Similar?
                </h3>
                <p className="text-muted-foreground mb-4">
                  Discover more handcrafted pieces you might love
                </p>
                <Button onClick={() => window.location.href = '/products'}>
                  Browse Collection
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default Wishlist;
