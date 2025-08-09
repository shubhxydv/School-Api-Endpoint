// src/routes/schools.js
const express = require('express');
const router = express.Router();
const { 
  addSchool, 
  listSchools, 
  getSchoolById, 
  updateSchool, 
  deleteSchool, 
  searchSchools,
  getSchoolStats
} = require('../controllers/schoolsController');

// Middleware for JSON parsing (already handled in server.js, but good to have backup)
router.use(express.json());

// Add a new school
// POST /api/addSchool
router.post('/addSchool', addSchool);

// List schools sorted by proximity to user location
// GET /api/listSchools?latitude=13.0827&longitude=80.2707&limit=10&offset=0&radius=50
router.get('/listSchools', listSchools);

// Get school statistics (must be before :id route)
// GET /api/schools/stats
router.get('/schools/stats', getSchoolStats);

// Search schools by name or address
// GET /api/schools/search?query=green&limit=10&school_type=private
router.get('/schools/search', searchSchools);

// Get a specific school by ID
// GET /api/schools/1
router.get('/schools/:id', getSchoolById);

// Update a school by ID
// PUT /api/schools/1
router.put('/schools/:id', updateSchool);

// Delete a school by ID (soft delete - marks as inactive)
// DELETE /api/schools/1
router.delete('/schools/:id', deleteSchool);

// Route documentation endpoint
router.get('/', (req, res) => {
  res.json({
    message: 'School Management API Routes',
    available_routes: [
      {
        method: 'POST',
        path: '/api/addSchool',
        description: 'Add a new school',
        required_fields: ['name', 'address', 'latitude', 'longitude'],
        optional_fields: ['phone', 'email', 'website', 'established_year', 'school_type', 'student_capacity', 'grade_levels']
      },
      {
        method: 'GET',
        path: '/api/listSchools',
        description: 'List schools sorted by proximity',
        required_params: ['latitude', 'longitude'],
        optional_params: ['limit', 'offset', 'radius', 'school_type']
      },
      {
        method: 'GET',
        path: '/api/schools/stats',
        description: 'Get database statistics',
        params: []
      },
      {
        method: 'GET',
        path: '/api/schools/search',
        description: 'Search schools by name or address',
        required_params: ['query'],
        optional_params: ['limit', 'offset', 'school_type']
      },
      {
        method: 'GET',
        path: '/api/schools/:id',
        description: 'Get school details by ID',
        params: ['id (integer)']
      },
      {
        method: 'PUT',
        path: '/api/schools/:id',
        description: 'Update school information',
        params: ['id (integer)'],
        optional_fields: ['name', 'address', 'latitude', 'longitude', 'phone', 'email', 'website', 'established_year', 'school_type', 'student_capacity', 'grade_levels', 'is_active']
      },
      {
        method: 'DELETE',
        path: '/api/schools/:id',
        description: 'Soft delete a school (marks as inactive)',
        params: ['id (integer)']
      }
    ]
  });
});

module.exports = router;
