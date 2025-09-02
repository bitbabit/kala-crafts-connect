// Export all models
const User = require('./User');
const Product = require('./Product');
const Category = require('./Category');
const Vendor = require('./Vendor');
const Attribute = require('./Attribute');
const AttributeGroup = require('./AttributeGroup');
const Order = require('./Order');
const Wishlist = require('./Wishlist');
const Review = require('./Review');

// Define associations
const defineAssociations = (sequelize) => {
  // User associations
  User.hasMany(Order, { foreignKey: 'customer_id', as: 'orders' });
  User.hasMany(Wishlist, { foreignKey: 'customer_id', as: 'wishlist' });
  User.hasMany(Review, { foreignKey: 'customer_id', as: 'reviews' });

  // Product associations
  Product.belongsTo(Vendor, { foreignKey: 'vendor_id', as: 'vendor' });
  Product.hasMany(Review, { foreignKey: 'product_id', as: 'reviews' });
  Product.hasMany(Wishlist, { foreignKey: 'product_id', as: 'wishlist' });

  // Category associations
  Category.hasMany(Category, { foreignKey: 'parent_id', as: 'children' });
  Category.belongsTo(Category, { foreignKey: 'parent_id', as: 'parent' });

  // Vendor associations
  Vendor.hasMany(Product, { foreignKey: 'vendor_id', as: 'products' });

  // Attribute associations
  Attribute.belongsTo(AttributeGroup, { foreignKey: 'group_id', as: 'group' });

  // Order associations
  Order.belongsTo(User, { foreignKey: 'customer_id', as: 'customer' });

  // Wishlist associations
  Wishlist.belongsTo(User, { foreignKey: 'customer_id', as: 'customer' });
  Wishlist.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

  // Review associations
  Review.belongsTo(User, { foreignKey: 'customer_id', as: 'customer' });
  Review.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });
  Review.belongsTo(Order, { foreignKey: 'order_id', as: 'order' });
};

module.exports = {
  User,
  Product,
  Category,
  Vendor,
  Attribute,
  AttributeGroup,
  Order,
  Wishlist,
  Review,
  defineAssociations
};
