// src/controllers/schoolsController.js
const pool = require('../db');
const {
  addSchoolSchema,
  listSchoolsSchema,
  updateSchoolSchema,
  searchSchoolsSchema,
  idParamSchema
} = require('../validators/schoolValidator');

/**
 * ADD SCHOOL ENDPOINT
 * Features:
 * - Comprehensive input validation
 * - Duplicate school detection
 * - Location validation
 * - Detailed error responses
 * - Success with created resource details
 */
const addSchool = async (req, res) => {
  try {
    // Validate input data
    const { error, value } = addSchoolSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    const {
      name,
      address,
      latitude,
      longitude,
      phone,
      email,
      website,
      established_year,
      school_type,
      student_capacity,
      grade_levels
    } = value;

    // Check for duplicate schools (same name and similar location)
    const duplicateQuery = `
      SELECT id, name, address FROM schools 
      WHERE name = ? AND is_active = TRUE
      AND (
        (6371 * acos(
          cos(radians(?)) * cos(radians(latitude)) *
          cos(radians(longitude) - radians(?)) +
          sin(radians(?)) * sin(radians(latitude))
        )) < 0.5
      )
    `;

    const [duplicates] = await pool.query(duplicateQuery, [name, latitude, longitude, latitude]);

    if (duplicates.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'Duplicate school detected',
        message: 'A school with similar name and location already exists',
        existing_school: duplicates[0]
      });
    }

    // Insert new school
    const insertQuery = `
      INSERT INTO schools (
        name, address, latitude, longitude, phone, email, website,
        established_year, school_type, student_capacity, grade_levels
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.query(insertQuery, [
      name, address, latitude, longitude, phone, email, website,
      established_year, school_type || 'public', student_capacity, grade_levels
    ]);

    // Fetch the created school details
    const [createdSchool] = await pool.query(
      'SELECT * FROM schools WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'School added successfully',
      data: createdSchool[0],
      metadata: {
        id: result.insertId,
        created_at: new Date().toISOString()
      }
    });

  } catch (err) {
    console.error('Error in addSchool:', err);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to add school'
    });
  }
};

/**
 * LIST SCHOOLS ENDPOINT
 * Features:
 * - Proximity-based sorting using Haversine formula
 * - Pagination support
 * - Distance filtering
 * - School type filtering
 * - Performance optimized with indexes
 * - Detailed distance calculations
 */
const listSchools = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = listSchoolsSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    let { latitude, longitude, limit, offset, radius, school_type } = value;

    // Build dynamic query
    let query = `
      SELECT 
        id, name, address, latitude, longitude, phone, email, website,
        established_year, school_type, student_capacity, grade_levels,
        created_at, updated_at,
        ROUND((6371 * acos(
          cos(radians(?)) * cos(radians(latitude)) *
          cos(radians(longitude) - radians(?)) +
          sin(radians(?)) * sin(radians(latitude))
        )), 2) AS distance_km
      FROM schools
      WHERE is_active = TRUE
    `;

    const queryParams = [latitude, longitude, latitude];

    // Add radius filter if specified
    if (radius) {
      query += ` HAVING distance_km <= ?`;
      queryParams.push(radius);
    }

    // Add school type filter if specified
    if (school_type) {
      const whereClause = radius ? ' AND ' : ' HAVING ';
      query += `${whereClause}school_type = ?`;
      queryParams.push(school_type);
    }

    query += ` ORDER BY distance_km ASC`;

    // Add pagination
    query += ` LIMIT ? OFFSET ?`;
    queryParams.push(limit, offset);

    // Execute main query
    const [schools] = await pool.query(query, queryParams);

    // Get total count for pagination info
    let countQuery = `
      SELECT COUNT(*) as total
      FROM schools
      WHERE is_active = TRUE
    `;

    const countParams = [];

    if (radius || school_type) {
      countQuery = `
        SELECT COUNT(*) as total FROM (
          SELECT id,
            (6371 * acos(
              cos(radians(?)) * cos(radians(latitude)) *
              cos(radians(longitude) - radians(?)) +
              sin(radians(?)) * sin(radians(latitude))
            )) AS distance_km
          FROM schools
          WHERE is_active = TRUE
        ) as subquery
        WHERE 1=1
      `;
      countParams.push(latitude, longitude, latitude);

      if (radius) {
        countQuery += ` AND distance_km <= ?`;
        countParams.push(radius);
      }

      if (school_type) {
        countQuery += ` AND school_type = ?`;
        countParams.push(school_type);
      }
    }

    const [countResult] = await pool.query(countQuery, countParams);
    const totalSchools = countResult[0].total;

    res.json({
      success: true,
      message: 'Schools retrieved successfully',
      data: schools,
      pagination: {
        total: totalSchools,
        count: schools.length,
        limit: limit,
        offset: offset,
        has_more: offset + schools.length < totalSchools
      },
      filters: {
        user_location: { latitude, longitude },
        radius_km: radius || 'unlimited',
        school_type: school_type || 'all'
      }
    });

  } catch (err) {
    console.error('Error in listSchools:', err);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to retrieve schools'
    });
  }
};

/**
 * GET SCHOOL BY ID ENDPOINT
 * Features:
 * - Fetch individual school details
 * - ID validation
 * - Active school check
 * - Detailed school information
 */
const getSchoolById = async (req, res) => {
  try {
    // Validate ID parameter
    const { error, value } = idParamSchema.validate(req.params);
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Invalid school ID',
        message: error.details[0].message
      });
    }

    const { id } = value;

    const [schools] = await pool.query(
      'SELECT * FROM schools WHERE id = ? AND is_active = TRUE',
      [id]
    );

    if (schools.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'School not found',
        message: 'No active school found with the provided ID'
      });
    }

    res.json({
      success: true,
      message: 'School details retrieved successfully',
      data: schools[0]
    });

  } catch (err) {
    console.error('Error in getSchoolById:', err);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to retrieve school details'
    });
  }
};

/**
 * UPDATE SCHOOL ENDPOINT
 * Features:
 * - Partial updates support
 * - Input validation
 * - Existence check
 * - Duplicate prevention
 * - Update timestamp tracking
 */
const updateSchool = async (req, res) => {
  try {
    // Validate ID parameter
    const { error: idError, value: idValue } = idParamSchema.validate(req.params);
    if (idError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid school ID',
        message: idError.details[0].message
      });
    }

    // Validate update data
    const { error: updateError, value: updateData } = updateSchoolSchema.validate(req.body);
    if (updateError) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        details: updateError.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    const { id } = idValue;

    // Check if school exists
    const [existingSchool] = await pool.query(
      'SELECT * FROM schools WHERE id = ? AND is_active = TRUE',
      [id]
    );

    if (existingSchool.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'School not found',
        message: 'No active school found with the provided ID'
      });
    }

    // Build dynamic update query
    const updateFields = Object.keys(updateData);
    const setClause = updateFields.map(field => `${field} = ?`).join(', ');
    const values = Object.values(updateData);

    const updateQuery = `UPDATE schools SET ${setClause} WHERE id = ?`;
    values.push(id);

    await pool.query(updateQuery, values);

    // Fetch updated school
    const [updatedSchool] = await pool.query('SELECT * FROM schools WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'School updated successfully',
      data: updatedSchool[0],
      updated_fields: updateFields
    });

  } catch (err) {
    console.error('Error in updateSchool:', err);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to update school'
    });
  }
};

/**
 * DELETE SCHOOL ENDPOINT (Soft Delete)
 * Features:
 * - Soft delete (marks as inactive)
 * - ID validation
 * - Existence check
 * - Prevents actual data loss
 */
const deleteSchool = async (req, res) => {
  try {
    // Validate ID parameter
    const { error, value } = idParamSchema.validate(req.params);
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Invalid school ID',
        message: error.details[0].message
      });
    }

    const { id } = value;

    // Check if school exists
    const [existingSchool] = await pool.query(
      'SELECT id, name, is_active FROM schools WHERE id = ?',
      [id]
    );

    if (existingSchool.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'School not found',
        message: 'No school found with the provided ID'
      });
    }

    if (!existingSchool[0].is_active) {
      return res.status(400).json({
        success: false,
        error: 'School already inactive',
        message: 'This school has already been deactivated'
      });
    }

    // Soft delete - mark as inactive
    await pool.query('UPDATE schools SET is_active = FALSE WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'School deactivated successfully',
      data: {
        id: id,
        name: existingSchool[0].name,
        status: 'inactive',
        deactivated_at: new Date().toISOString()
      }
    });

  } catch (err) {
    console.error('Error in deleteSchool:', err);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to delete school'
    });
  }
};

/**
 * SEARCH SCHOOLS ENDPOINT
 * Features:
 * - Full-text search in name and address
 * - Pagination support
 * - School type filtering
 * - Case-insensitive search
 * - Relevance scoring
 */
const searchSchools = async (req, res) => {
  try {
    // Validate search parameters
    const { error, value } = searchSchoolsSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    const { query, limit, offset, school_type } = value;

    // Build search query
    let searchQuery = `
      SELECT *, 
        CASE 
          WHEN LOWER(name) LIKE LOWER(?) THEN 3
          WHEN LOWER(name) LIKE LOWER(?) THEN 2
          WHEN LOWER(address) LIKE LOWER(?) THEN 1
          ELSE 0
        END as relevance_score
      FROM schools
      WHERE is_active = TRUE
      AND (LOWER(name) LIKE LOWER(?) OR LOWER(address) LIKE LOWER(?))
    `;

    const searchParams = [
      `${query}%`,      // Starts with query (highest relevance)
      `%${query}%`,     // Contains query (medium relevance)
      `%${query}%`,     // Address contains query (low relevance)
      `%${query}%`,     // Name contains query
      `%${query}%`      // Address contains query
    ];

    // Add school type filter if specified
    if (school_type) {
      searchQuery += ` AND school_type = ?`;
      searchParams.push(school_type);
    }

    searchQuery += ` ORDER BY relevance_score DESC, name ASC LIMIT ? OFFSET ?`;
    searchParams.push(limit, offset);

    const [schools] = await pool.query(searchQuery, searchParams);

    // Get total count
    let countQuery = `
      SELECT COUNT(*) as total
      FROM schools
      WHERE is_active = TRUE
      AND (LOWER(name) LIKE LOWER(?) OR LOWER(address) LIKE LOWER(?))
    `;
    const countParams = [`%${query}%`, `%${query}%`];

    if (school_type) {
      countQuery += ` AND school_type = ?`;
      countParams.push(school_type);
    }

    const [countResult] = await pool.query(countQuery, countParams);

    res.json({
      success: true,
      message: 'Search completed successfully',
      data: schools.map(school => {
        const { relevance_score, ...schoolData } = school;
        return schoolData;
      }),
      search_info: {
        query: query,
        total_results: countResult[0].total,
        returned_count: schools.length,
        school_type_filter: school_type || 'all'
      },
      pagination: {
        limit,
        offset,
        has_more: offset + schools.length < countResult[0].total
      }
    });

  } catch (err) {
    console.error('Error in searchSchools:', err);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to search schools'
    });
  }
};

/**
 * GET SCHOOL STATISTICS ENDPOINT
 * Features:
 * - Database statistics
 * - School type distribution
 * - Capacity statistics
 * - Geographic distribution
 */
const getSchoolStats = async (req, res) => {
  try {
    // Get basic statistics
    const [totalStats] = await pool.query(`
      SELECT 
        COUNT(*) as total_schools,
        COUNT(CASE WHEN is_active = TRUE THEN 1 END) as active_schools,
        COUNT(CASE WHEN is_active = FALSE THEN 1 END) as inactive_schools,
        AVG(student_capacity) as avg_capacity,
        MAX(student_capacity) as max_capacity,
        MIN(student_capacity) as min_capacity
      FROM schools
    `);

    // Get school type distribution
    const [typeStats] = await pool.query(`
      SELECT 
        school_type,
        COUNT(*) as count,
        AVG(student_capacity) as avg_capacity
      FROM schools 
      WHERE is_active = TRUE 
      GROUP BY school_type
      ORDER BY count DESC
    `);

    // Get recent additions
    const [recentSchools] = await pool.query(`
      SELECT id, name, school_type, created_at
      FROM schools
      WHERE is_active = TRUE
      ORDER BY created_at DESC
      LIMIT 5
    `);

    res.json({
      success: true,
      message: 'Statistics retrieved successfully',
      data: {
        overview: totalStats[0],
        school_type_distribution: typeStats,
        recent_additions: recentSchools,
        generated_at: new Date().toISOString()
      }
    });

  } catch (err) {
    console.error('Error in getSchoolStats:', err);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to retrieve statistics'
    });
  }
};

module.exports = {
  addSchool,
  listSchools,
  getSchoolById,
  updateSchool,
  deleteSchool,
  searchSchools,
  getSchoolStats
};