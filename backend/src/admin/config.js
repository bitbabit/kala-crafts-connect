const { sequelize } = require('../database/connection');
const config = require('../config');

// Import custom components and actions
const uploadFeature = require('@adminjs/upload');
const { componentLoader } = require('./components');

// AdminJS configuration
const adminConfig = {
  // Database configuration
  databases: [sequelize],
  
  // Root path for admin panel
  rootPath: '/admin',
  
  // Branding
  branding: {
    companyName: 'Kala Crafts Admin',
    logo: '/assets/logo-admin.png',
    softwareBrothers: false,
    favicon: '/assets/favicon.ico',
    theme: {
      colors: {
        primary100: '#fff',
        primary80: '#F7F7F7',
        primary60: '#C8A882',
        primary40: '#A67C52',
        primary20: '#8B4513',
        grey100: '#000',
        grey80: '#333',
        grey60: '#666',
        grey40: '#999',
        grey20: '#ccc',
        filterBg: '#fff',
        accent: '#C8A882',
        hoverBg: '#F5F5F5'
      }
    }
  },

  // Locale configuration
  locale: {
    language: 'en',
    availableLanguages: ['en'],
    translations: {
      en: {
        // Custom translations for Indian e-commerce context
        resources: {
          products: {
            name: 'Products',
            properties: {
              name: 'Product Name',
              sku: 'SKU',
              price: 'Price (₹)',
              status: 'Status',
              type: 'Product Type'
            }
          },
          categories: {
            name: 'Categories',
            properties: {
              name: 'Category Name',
              slug: 'URL Slug',
              path: 'Category Path'
            }
          },
          vendors: {
            name: 'Vendors',
            properties: {
              business_name: 'Business Name',
              contact_email: 'Contact Email',
              status: 'Vendor Status',
              commission_rate: 'Commission Rate (%)'
            }
          },
          orders: {
            name: 'Orders',
            properties: {
              order_number: 'Order Number',
              total_amount: 'Total Amount (₹)',
              status: 'Order Status',
              payment_status: 'Payment Status'
            }
          },
          users: {
            name: 'Customers',
            properties: {
              email: 'Email Address',
              first_name: 'First Name',
              last_name: 'Last Name',
              status: 'Account Status'
            }
          }
        },
        actions: {
          new: 'Add New',
          edit: 'Edit',
          delete: 'Delete',
          bulkDelete: 'Delete Selected',
          show: 'View Details',
          list: 'List All'
        }
      }
    }
  },

  // Resource configurations
  resources: [
    // CORE CATALOG MANAGEMENT
    {
      resource: sequelize.models.Products || 'products',
      options: {
        id: 'products',
        navigation: {
          name: 'Catalog Management',
          icon: 'Package'
        },
        listProperties: ['sku', 'name', 'type', 'status', 'price', 'created_at'],
        showProperties: ['sku', 'name', 'slug', 'description', 'type', 'status', 'visibility', 'price', 'cost', 'weight', 'attributes'],
        editProperties: ['sku', 'name', 'slug', 'description', 'short_description', 'type', 'status', 'visibility', 'price', 'cost', 'weight', 'dimensions', 'meta_title', 'meta_description'],
        filterProperties: ['sku', 'name', 'type', 'status', 'price'],
        properties: {
          name: {
            type: 'mixed',
            isTitle: true
          },
          description: {
            type: 'richtext'
          },
          price: {
            type: 'currency',
            props: {
              currency: 'INR'
            }
          },
          attributes: {
            type: 'mixed'
          },
          created_at: {
            type: 'datetime',
            isDisabled: true
          }
        },
        actions: {
          new: {
            before: async (request) => {
              // Auto-generate SKU if not provided
              if (!request.payload.sku) {
                const count = await sequelize.models.Products.count();
                request.payload.sku = `KC${String(count + 1).padStart(6, '0')}`;
              }
              return request;
            }
          }
        }
      }
    },

    // CATEGORIES
    {
      resource: 'categories',
      options: {
        id: 'categories', 
        navigation: {
          name: 'Catalog Management',
          icon: 'List'
        },
        listProperties: ['name', 'slug', 'level', 'sort_order', 'is_active'],
        properties: {
          name: {
            type: 'mixed',
            isTitle: true
          },
          path: {
            type: 'string',
            isDisabled: true
          }
        }
      }
    },

    // ATTRIBUTES MANAGEMENT
    {
      resource: 'attributes',
      options: {
        id: 'attributes',
        navigation: {
          name: 'Attribute Management',
          icon: 'Settings'
        },
        listProperties: ['code', 'name', 'type_id', 'is_filterable', 'is_required', 'is_active'],
        properties: {
          name: {
            type: 'mixed',
            isTitle: true
          }
        }
      }
    },

    {
      resource: 'attribute_groups',
      options: {
        id: 'attribute_groups',
        navigation: {
          name: 'Attribute Management',
          icon: 'Folder'
        }
      }
    },

    {
      resource: 'attribute_types',
      options: {
        id: 'attribute_types',
        navigation: {
          name: 'Attribute Management',
          icon: 'Type'
        }
      }
    },

    {
      resource: 'attribute_options',
      options: {
        id: 'attribute_options',
        navigation: {
          name: 'Attribute Management',
          icon: 'Menu'
        }
      }
    },

    // VENDOR MANAGEMENT
    {
      resource: 'vendors',
      options: {
        id: 'vendors',
        navigation: {
          name: 'Vendor Management',
          icon: 'Users'
        },
        listProperties: ['business_name', 'contact_email', 'status', 'verification_level', 'commission_rate'],
        properties: {
          business_name: {
            isTitle: true
          },
          description: {
            type: 'mixed'
          },
          commission_rate: {
            type: 'number',
            props: {
              min: 0,
              max: 50,
              step: 0.5
            }
          }
        }
      }
    },

    // ORDER MANAGEMENT
    {
      resource: 'orders',
      options: {
        id: 'orders',
        navigation: {
          name: 'Order Management',
          icon: 'ShoppingCart'
        },
        listProperties: ['order_number', 'user_id', 'status', 'payment_status', 'total_amount', 'created_at'],
        showProperties: ['order_number', 'status', 'payment_status', 'subtotal', 'tax_amount', 'shipping_amount', 'total_amount', 'shipping_address', 'created_at'],
        properties: {
          order_number: {
            isTitle: true
          },
          total_amount: {
            type: 'currency',
            props: {
              currency: 'INR'
            }
          },
          shipping_address: {
            type: 'mixed'
          }
        }
      }
    },

    {
      resource: 'order_items',
      options: {
        id: 'order_items',
        navigation: {
          name: 'Order Management',
          icon: 'Package'
        }
      }
    },

    // USER MANAGEMENT
    {
      resource: 'users',
      options: {
        id: 'users',
        navigation: {
          name: 'User Management',
          icon: 'User'
        },
        listProperties: ['email', 'first_name', 'last_name', 'status', 'created_at'],
        properties: {
          email: {
            isTitle: true
          },
          password_hash: {
            type: 'password',
            isVisible: { list: false, show: false, edit: true, filter: false }
          }
        }
      }
    },

    // REVIEWS & RATINGS
    {
      resource: 'reviews',
      options: {
        id: 'reviews',
        navigation: {
          name: 'Content Management',
          icon: 'Star'
        },
        listProperties: ['product_id', 'user_id', 'rating', 'is_approved', 'created_at'],
        properties: {
          comment: {
            type: 'textarea'
          }
        }
      }
    },

    // MEDIA ASSETS
    {
      resource: 'media_assets',
      options: {
        id: 'media_assets',
        navigation: {
          name: 'Media Management',
          icon: 'Image'
        },
        listProperties: ['key', 'mime_type', 'size_bytes', 'created_at'],
        properties: {
          key: {
            isTitle: true
          },
          metadata: {
            type: 'mixed'
          }
        }
      },
      features: [
        uploadFeature({
          provider: {
            local: {
              bucket: 'uploads',
              opts: {
                baseUrl: '/uploads'
              }
            }
          },
          properties: {
            key: 'key',
            bucket: 'storage_provider',
            mimeType: 'mime_type',
            size: 'size_bytes'
          }
        })
      ]
    },

    // MARKETING & PROMOTIONS
    {
      resource: 'coupons',
      options: {
        id: 'coupons',
        navigation: {
          name: 'Marketing',
          icon: 'Gift'
        },
        listProperties: ['code', 'name', 'type', 'value', 'is_active', 'valid_from', 'valid_until'],
        properties: {
          code: {
            isTitle: true
          }
        }
      }
    },

    // SYSTEM MANAGEMENT
    {
      resource: 'system_settings',
      options: {
        id: 'system_settings',
        navigation: {
          name: 'System',
          icon: 'Settings'
        },
        listProperties: ['key', 'group_name', 'type', 'is_public'],
        properties: {
          key: {
            isTitle: true
          },
          value: {
            type: 'mixed'
          }
        }
      }
    },

    {
      resource: 'admin_users',
      options: {
        id: 'admin_users',
        navigation: {
          name: 'System',
          icon: 'Shield'
        },
        properties: {
          password_hash: {
            type: 'password',
            isVisible: { list: false, show: false, edit: true, filter: false }
          }
        }
      }
    },

    {
      resource: 'audit_logs',
      options: {
        id: 'audit_logs',
        navigation: {
          name: 'System',
          icon: 'FileText'
        },
        actions: {
          new: {
            isVisible: false
          },
          edit: {
            isVisible: false
          },
          delete: {
            isVisible: false
          }
        }
      }
    }
  ],

  // Dashboard configuration
  dashboard: {
    component: componentLoader.add('Dashboard', './dashboard'),
    handler: async (request, response, context) => {
      // Dashboard analytics data
      const stats = await Promise.all([
        sequelize.query("SELECT COUNT(*) as count FROM products WHERE status = 'published'"),
        sequelize.query("SELECT COUNT(*) as count FROM orders WHERE created_at >= NOW() - INTERVAL '30 days'"),
        sequelize.query("SELECT COUNT(*) as count FROM users WHERE status = 'active'"),
        sequelize.query("SELECT COUNT(*) as count FROM vendors WHERE status = 'approved'"),
        sequelize.query("SELECT SUM(total_amount) as revenue FROM orders WHERE payment_status = 'paid' AND created_at >= NOW() - INTERVAL '30 days'")
      ]);

      return {
        stats: {
          totalProducts: stats[0][0][0].count,
          ordersThisMonth: stats[1][0][0].count,
          activeUsers: stats[2][0][0].count,
          approvedVendors: stats[3][0][0].count,
          monthlyRevenue: stats[4][0][0].revenue || 0
        }
      };
    }
  },

  // Version and environment info
  version: {
    admin: true,
    app: process.env.npm_package_version || '1.0.0'
  }
};

module.exports = adminConfig;
