// src/server.js
require('dotenv').config();
const express = require('express');
const pool = require('./db');
const schoolsRouter = require('./routes/schools');

const app = express();

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// CORS middleware (for frontend integration)
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to School Management API',
    version: '1.0.0',
    endpoints: {
      'GET /': 'API information',
      'GET /test-db': 'Database connection test',
      'POST /api/addSchool': 'Add a new school',
      'GET /api/listSchools': 'Get schools sorted by proximity',
      'GET /api/schools/:id': 'Get school by ID',
      'PUT /api/schools/:id': 'Update school information',
      'DELETE /api/schools/:id': 'Delete a school',
      'GET /api/schools/search': 'Search schools by name or location'
    }
  });
});

// Health check / Database test route
app.get('/test-db', async (req, res) => {
  try {
    console.log('Testing database connection...');
    
    // Simple connection test
    const [connectionTest] = await pool.query('SELECT 1 + 1 AS result, NOW() as server_time');
    console.log('Basic query successful');
    
    // Ensure schools table exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schools (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        address VARCHAR(255),
        latitude DECIMAL(10, 8),
        longitude DECIMAL(11, 8),
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Check if table exists and get count
    const [tableCheck] = await pool.query(`
      SELECT COUNT(*) as table_exists 
      FROM information_schema.tables 
      WHERE table_schema = ? AND table_name = 'schools'
    `, [process.env.DB_NAME || 'school_mgmt']);
    
    let schoolCount = 0;
    if (tableCheck[0].table_exists > 0) {
      const [countResult] = await pool.query('SELECT COUNT(*) as total FROM schools WHERE is_active = TRUE');
      schoolCount = countResult[0].total;
    }
    
    res.json({
      status: 'healthy',
      database: {
        connected: true,
        server_time: connectionTest[0].server_time,
        test_result: connectionTest[0].result,
        schools_table_exists: tableCheck[0].table_exists > 0,
        total_active_schools: schoolCount
      },
      api: {
        version: '1.0.0',
        uptime: Math.floor(process.uptime()),
        environment: process.env.NODE_ENV || 'development'
      }
    });
    
  } catch (err) {
    console.error('Database test failed:', err);
    res.status(500).json({
      status: 'unhealthy',
      database: {
        connected: false,
        error: err.message,
        code: err.code
      },
      troubleshooting: {
        check_env_file: 'Verify .env database credentials',
        check_mysql_server: 'Ensure MySQL server is running',
        check_database_exists: 'Verify database exists',
        check_table_exists: 'Run the database setup script'
      }
    });
  }
});

// Mount API routes
app.use('/api', schoolsRouter);

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    available_endpoints: [
      'GET /',
      'GET /test-db',
      'POST /api/addSchool',
      'GET /api/listSchools',
      'GET /api/schools/:id',
      'PUT /api/schools/:id',
      'DELETE /api/schools/:id'
    ]
  });
});

const PORT = process.env.PORT || 3001;
const server = app.listen(PORT, () => {
  console.log(`🚀 School Management API Server running on port ${PORT}`);
  console.log(`📍 Server URL: http://localhost:${PORT}`);
  console.log(`🔍 Test DB: http://localhost:${PORT}/test-db`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});
