const bcrypt = require('bcryptjs');
const { sequelize } = require('../database/connection');
const config = require('../config');
const logger = require('../utils/logger');

class AdminAuth {
  /**
   * AdminJS authentication function
   * @param {string} email - Admin email
   * @param {string} password - Admin password  
   * @returns {Promise<Object|false>} Admin user object or false
   */
  static async authenticate(email, password) {
    try {
      if (!email || !password) {
        logger.warn('Admin login attempt with missing credentials');
        return false;
      }

      // Find admin user by email
      const [adminUsers] = await sequelize.query(
        'SELECT * FROM admin_users WHERE email = $1 AND is_active = true',
        {
          bind: [email.toLowerCase().trim()],
          type: sequelize.QueryTypes.SELECT
        }
      );

      const adminUser = adminUsers[0];
      if (!adminUser) {
        logger.warn(`Admin login attempt with invalid email: ${email}`);
        return false;
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(password, adminUser.password_hash);
      if (!isValidPassword) {
        logger.warn(`Admin login attempt with invalid password for email: ${email}`);
        return false;
      }

      // Update last login timestamp
      await sequelize.query(
        'UPDATE admin_users SET last_login_at = NOW() WHERE id = $1',
        {
          bind: [adminUser.id],
          type: sequelize.QueryTypes.UPDATE
        }
      );

      // Log successful login
      logger.info(`Admin user logged in successfully: ${email}`);

      // Return admin user data (without password)
      const { password_hash, ...adminUserData } = adminUser;
      return {
        id: adminUserData.id,
        email: adminUserData.email,
        firstName: adminUserData.first_name,
        lastName: adminUserData.last_name,
        role: adminUserData.role,
        permissions: adminUserData.permissions,
        avatarUrl: null, // Can be added later
        title: `${adminUserData.first_name} ${adminUserData.last_name}`
      };
    } catch (error) {
      logger.error('Admin authentication error:', error);
      return false;
    }
  }

  /**
   * Check if admin user has specific permission
   * @param {Object} adminUser - Admin user object
   * @param {string} resource - Resource name (e.g., 'products', 'orders')
   * @param {string} action - Action name (e.g., 'create', 'read', 'update', 'delete')
   * @returns {boolean} Whether user has permission
   */
  static hasPermission(adminUser, resource, action) {
    try {
      // Super admin has all permissions
      if (adminUser.role === 'super_admin') {
        return true;
      }

      // Check specific permissions
      const permissions = adminUser.permissions || {};
      const resourcePermissions = permissions[resource];
      
      if (!resourcePermissions) {
        return false;
      }

      // If permissions is array, check if action is included
      if (Array.isArray(resourcePermissions)) {
        return resourcePermissions.includes(action);
      }

      // If permissions is boolean, return it for any action
      if (typeof resourcePermissions === 'boolean') {
        return resourcePermissions;
      }

      return false;
    } catch (error) {
      logger.error('Permission check error:', error);
      return false;
    }
  }

  /**
   * Create default admin user if none exists
   */
  static async createDefaultAdmin() {
    try {
      // Check if any admin users exist
      const [adminUsers] = await sequelize.query(
        'SELECT COUNT(*) as count FROM admin_users',
        { type: sequelize.QueryTypes.SELECT }
      );

      if (adminUsers[0].count > 0) {
        logger.info('Admin users already exist, skipping default admin creation');
        return;
      }

      // Hash default password
      const hashedPassword = await bcrypt.hash(config.ADMIN_PASSWORD, 12);

      // Create default admin user
      await sequelize.query(
        `INSERT INTO admin_users 
         (email, password_hash, first_name, last_name, role, permissions, is_active) 
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        {
          bind: [
            config.ADMIN_EMAIL,
            hashedPassword,
            'Super',
            'Admin',
            'super_admin',
            JSON.stringify({
              users: ['create', 'read', 'update', 'delete'],
              products: ['create', 'read', 'update', 'delete'],
              categories: ['create', 'read', 'update', 'delete'],
              attributes: ['create', 'read', 'update', 'delete'],
              vendors: ['create', 'read', 'update', 'delete'],
              orders: ['create', 'read', 'update', 'delete'],
              reviews: ['create', 'read', 'update', 'delete'],
              media: ['create', 'read', 'update', 'delete'],
              coupons: ['create', 'read', 'update', 'delete'],
              system: ['create', 'read', 'update', 'delete']
            }),
            true
          ],
          type: sequelize.QueryTypes.INSERT
        }
      );

      logger.info(`Default admin user created: ${config.ADMIN_EMAIL}`);
    } catch (error) {
      logger.error('Error creating default admin user:', error);
    }
  }

  /**
   * Hash password for admin user
   * @param {string} password - Plain text password
   * @returns {Promise<string>} Hashed password
   */
  static async hashPassword(password) {
    return bcrypt.hash(password, 12);
  }

  /**
   * Verify admin session middleware
   */
  static verifySession() {
    return (req, res, next) => {
      if (!req.session || !req.session.adminUser) {
        return res.status(401).json({ error: 'Admin authentication required' });
      }
      
      req.adminUser = req.session.adminUser;
      next();
    };
  }

  /**
   * Check specific permission middleware
   * @param {string} resource - Resource name
   * @param {string} action - Action name
   */
  static requirePermission(resource, action) {
    return (req, res, next) => {
      if (!req.adminUser) {
        return res.status(401).json({ error: 'Admin authentication required' });
      }

      if (!this.hasPermission(req.adminUser, resource, action)) {
        return res.status(403).json({ 
          error: 'Insufficient permissions',
          required: { resource, action }
        });
      }

      next();
    };
  }

  /**
   * Role-based access control
   * @param {string[]} allowedRoles - Array of allowed roles
   */
  static requireRole(allowedRoles) {
    return (req, res, next) => {
      if (!req.adminUser) {
        return res.status(401).json({ error: 'Admin authentication required' });
      }

      if (!allowedRoles.includes(req.adminUser.role)) {
        return res.status(403).json({ 
          error: 'Insufficient role permissions',
          required: allowedRoles,
          current: req.adminUser.role
        });
      }

      next();
    };
  }
}

module.exports = AdminAuth;
