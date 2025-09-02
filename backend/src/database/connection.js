const { Sequelize } = require('sequelize');
const config = require('../config');
const logger = require('../utils/logger');

// Database connection configuration
const sequelizeConfig = {
  dialect: 'postgres',
  logging: config.isDevelopment ? (msg) => logger.debug(msg) : false,
  pool: {
    max: 20,
    min: 0,
    acquire: 60000,
    idle: 10000
  },
  retry: {
    match: [
      /ETIMEDOUT/,
      /EHOSTUNREACH/,
      /ECONNRESET/,
      /ECONNREFUSED/,
      /ETIMEDOUT/,
      /ESOCKETTIMEDOUT/,
      /EHOSTUNREACH/,
      /EPIPE/,
      /EAI_AGAIN/,
      /SequelizeConnectionError/,
      /SequelizeConnectionRefusedError/,
      /SequelizeHostNotFoundError/,
      /SequelizeHostNotReachableError/,
      /SequelizeInvalidConnectionError/,
      /SequelizeConnectionTimedOutError/
    ],
    max: 3
  },
  dialectOptions: {
    // Enable SSL in production
    ...(config.isProduction && {
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    }),
    // Handle UUID type
    useUTC: false,
    dateStrings: true,
    typeCast: true
  },
  timezone: '+05:30', // India timezone
  define: {
    underscored: true,
    freezeTableName: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
};

// Create Sequelize instance
const sequelize = new Sequelize(config.DATABASE_URL, sequelizeConfig);

// Test connection
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    logger.info('Database connection has been established successfully');
    return true;
  } catch (error) {
    logger.error('Unable to connect to the database:', error);
    return false;
  }
};

// Connection event handlers
sequelize.beforeConnect((config) => {
  logger.debug('Attempting to connect to database...');
});

sequelize.afterConnect((connection) => {
  logger.info('Successfully connected to database');
});

sequelize.beforeDisconnect(() => {
  logger.info('Disconnecting from database...');
});

sequelize.afterDisconnect(() => {
  logger.info('Disconnected from database');
});

// Export sequelize instance and utilities
module.exports = {
  sequelize,
  testConnection,
  
  // Helper methods for raw queries with better error handling
  async query(sql, options = {}) {
    try {
      const [results, metadata] = await sequelize.query(sql, {
        type: Sequelize.QueryTypes.SELECT,
        logging: config.isDevelopment,
        ...options
      });
      return results;
    } catch (error) {
      logger.error('Database query error:', error);
      throw error;
    }
  },

  async transaction(callback) {
    const t = await sequelize.transaction();
    try {
      const result = await callback(t);
      await t.commit();
      return result;
    } catch (error) {
      await t.rollback();
      throw error;
    }
  },

  // Health check method
  async healthCheck() {
    try {
      await sequelize.authenticate();
      const [results] = await sequelize.query('SELECT 1 as health');
      return {
        status: 'healthy',
        connection: 'active',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        connection: 'failed',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  },

  // Close connection gracefully
  async close() {
    try {
      await sequelize.close();
      logger.info('Database connection closed');
    } catch (error) {
      logger.error('Error closing database connection:', error);
      throw error;
    }
  }
};

// Re-export Sequelize for use in models
module.exports.Sequelize = Sequelize;
module.exports.DataTypes = Sequelize.DataTypes;

// Make sequelize instance the default export for AdminJS
module.exports.default = sequelize;
