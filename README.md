# School Management API

A comprehensive Node.js REST API for managing school data with proximity-based search functionality.

## 🚀 Features

### Core Functionality
- **Add Schools**: Create new school records with comprehensive validation
- **List Schools**: Retrieve schools sorted by proximity to user location
- **Update Schools**: Modify existing school information
- **Delete Schools**: Soft delete functionality (marks as inactive)
- **Search Schools**: Full-text search by name or address
- **Statistics**: Database analytics and school distribution data

### Advanced Features
- **Proximity Calculation**: Uses Haversine formula for accurate distance calculations
- **Pagination**: Efficient data retrieval with limit/offset support
- **Filtering**: Filter by school type, radius, and active status
- **Input Validation**: Comprehensive validation using Joi
- **Error Handling**: Detailed error responses with proper HTTP status codes
- **Database Pooling**: Optimized MySQL connection management
- **Soft Deletes**: Data preservation with inactive status
- **Performance Optimization**: Database indexes for location-based queries

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL
- **Validation**: Joi
- **Environment**: dotenv
- **Database Driver**: mysql2

## 📋 Prerequisites

- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm or yarn

## 🔧 Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd school-api-project
```

2. **Install dependencies**
```bash
npm install
```

3. **Environment Setup**
Create a `.env` file in the root directory:
```env
PORT=3000
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=school_mgmt
DB_PORT=3306
```

4. **Database Setup**
- Create the database and run the SQL schema provided
- The application will automatically connect and verify the database

5. **Start the server**
```bash
# Development
npm run dev

# Production
npm start
```

## 📚 API Endpoints

### Health Checks
- `GET /` - API information and available endpoints
- `GET /test-db` - Database connection test

### School Management

#### 1. Add School
**Endpoint**: `POST /api/addSchool`

**Features**:
- Comprehensive input validation
- Duplicate school detection
- Location coordinate validation
- Optional fields support

**Required Fields**:
```json
{
  "name": "string (2-255 chars)",
  "address": "string (5-500 chars)",
  "latitude": "number (-90 to 90)",
  "longitude": "number (-180 to 180)"
}
```

**Optional Fields**:
```json
{
  "phone": "string (valid phone format)",
  "email": "string (valid email)",
  "website": "string (valid URL)",
  "established_year": "number (1800-current year)",
  "school_type": "enum (public, private, charter, international)",
  "student_capacity": "number (1-10000)",
  "grade_levels": "string (max 50 chars)"
}
```

**Response**:
```json
{
  "success": true,
  "message": "School added successfully",
  "data": {
    "id": 1,
    "name": "Green Valley High",
    "address": "123 Oak Street, Chennai",
    "latitude": 13.0827,
    "longitude": 80.2707,
    "created_at": "2024-01-01T12:00:00.000Z"
  }
}
```

#### 2. List Schools by Proximity
**Endpoint**: `GET /api/listSchools`

**Features**:
- Proximity-based sorting using Haversine formula
- Distance calculation in kilometers
- Pagination support
- Radius filtering
- School type filtering

**Parameters**:
- `latitude` (required): User's latitude
- `longitude` (required): User's longitude
- `limit` (optional): Number of results (1-100, default: 10)
- `offset` (optional): Results offset (default: 0)
- `radius` (optional): Maximum distance in km (0.1-1000)
- `school_type` (optional): Filter by school type

**Response**:
```json
{
  "success": true,
  "message": "Schools retrieved successfully",
  "data": [
    {
      "id": 1,
      "name": "Green Valley High",
      "address": "123 Oak Street, Chennai",
      "latitude": 13.0827,
      "longitude": 80.2707,
      "distance_km": 2.45,
      "school_type": "private",
      "student_capacity": 1200
    }]
}