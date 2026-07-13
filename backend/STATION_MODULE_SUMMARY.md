# Station Management Module - Complete ✅

## Overview
Complete station/bus stop management system with GPS coordinates, multi-language support, and route associations.

## Files Created

### 1. Repository Layer
- **`src/repositories/stationRepository.js`**
  - `findAll(skip, take, filters)` - Paginated list with search & filters
  - `findById(id)` - Find by primary key ID
  - `findByStationId(stationId)` - Find by custom station ID
  - `findByRouteName(routeName)` - Get all stations for a route
  - `create(stationData)` - Create new station
  - `update(id, stationData)` - Update station
  - `remove(id)` - Delete station
  - `updateSequence(routeName, stations)` - Bulk update station order
  - `exists(stationId)` - Check if station exists

### 2. Service Layer
- **`src/services/stationService.js`**
  - `getAllStations(filters, pagination)` - List with pagination
  - `getStationById(id)` - Get single station
  - `getStationByStationId(stationId)` - Get by custom ID
  - `getStationsByRoute(routeName)` - Get route's stations
  - `createStation(stationData)` - Create with validation
  - `updateStation(id, stationData)` - Update station
  - `deleteStation(id)` - Delete station
  - `reorderStations(routeName, stationOrder)` - Update sequence

### 3. Validation Layer
- **`src/validators/stationValidator.js`**
  - `createStationSchema` - Joi schema for creation
  - `updateStationSchema` - Joi schema for updates
  - `reorderStationsSchema` - Joi schema for reordering
  - `validate(schema)` - Middleware factory

### 4. Controller Layer
- **`src/controllers/stationController.js`**
  - `getStations` - GET /api/v1/stations
  - `getStation` - GET /api/v1/stations/:id
  - `getStationByStationId` - GET /api/v1/stations/station-id/:stationId
  - `getStationsByRoute` - GET /api/v1/stations/route/:routeName
  - `createStation` - POST /api/v1/stations
  - `updateStation` - PUT /api/v1/stations/:id
  - `deleteStation` - DELETE /api/v1/stations/:id
  - `reorderStations` - PUT /api/v1/stations/reorder

### 5. Routes
- **`src/routes/stationRoutes.js`**
  - All routes mounted with authentication
  - Role-based authorization for write operations

## API Endpoints

### Public (No authentication)
None - All station endpoints require authentication

### Protected (Require JWT)

**Read Operations (All authenticated users):**
- `GET /api/v1/stations` - List all stations (paginated)
- `GET /api/v1/stations/:id` - Get station by ID
- `GET /api/v1/stations/station-id/:stationId` - Get by custom station ID
- `GET /api/v1/stations/route/:routeName` - Get stations for route

**Write Operations (Admin/Operator only):**
- `POST /api/v1/stations` - Create new station
- `PUT /api/v1/stations/:id` - Update station
- `PUT /api/v1/stations/reorder` - Reorder station sequence

**Delete Operations (Admin only):**
- `DELETE /api/v1/stations/:id` - Delete station

## Features

✅ **Pagination & Search**
- Page-based pagination (default: 10 items)
- Search by station name, station ID, regional names
- Filter by route name
- Sort by any field (default: Sequence ASC)

✅ **GPS Validation**
- Latitude: -90 to 90 degrees
- Longitude: -180 to 180 degrees
- Accepts both string and number formats

✅ **Multi-language Support**
- English station name (required)
- Regional language 1 name (optional)
- Regional language 2 name (optional)

✅ **Route Association**
- Foreign key to tbl_routedetails
- Validates route exists before creating station
- Auto-assigns sequence if not provided

✅ **Station Ordering**
- Sequence field for stop order
- Bulk reorder endpoint
- Auto-increments sequence for new stations

✅ **Role-based Access Control**
- Read: All authenticated users
- Create/Update: Admin, Operator
- Delete: Admin only

✅ **Data Integrity**
- Checks for duplicate StationId
- Validates route exists
- Transaction-based sequence updates

## Database Model

```prisma
tbl_stationdetails:
- Id (SERIAL PRIMARY KEY)
- StationName (VARCHAR 200, required)
- StationId (VARCHAR 50, unique, optional)
- Reg1StationName (VARCHAR 200, optional)
- Reg2StationName (VARCHAR 200, optional)
- Latitude (VARCHAR 30, optional)
- Longitude (VARCHAR 30, optional)
- RouteName (VARCHAR 100, FK to tbl_routedetails, required)
- Sequence (INTEGER, required)
- IsActive (BOOLEAN, default true)
```

## Request/Response Examples

### Create Station
```json
POST /api/v1/stations
{
  "StationName": "Central Station",
  "StationId": "CS001",
  "RouteName": "Route-101",
  "Reg1StationName": "सेंट्रल स्टेशन",
  "Reg2StationName": "సెంట్రల్ స్టేషన్",
  "Latitude": "28.6139",
  "Longitude": "77.2090",
  "Sequence": 1
}
```

### Response
```json
{
  "success": true,
  "message": "Station created successfully",
  "data": {
    "id": 1,
    "StationName": "Central Station",
    "StationId": "CS001",
    "RouteName": "Route-101",
    "Sequence": 1,
    "IsActive": true,
    "route": {
      "RouteName": "Route-101",
      "SrcName": "Terminal A",
      "DesName": "Terminal B"
    }
  }
}
```

### Reorder Stations
```json
PUT /api/v1/stations/reorder
{
  "routeName": "Route-101",
  "stations": [
    { "id": 5, "StationName": "Stop A" },
    { "id": 3, "StationName": "Stop B" },
    { "id": 8, "StationName": "Stop C" }
  ]
}
```

## Validation Rules

### StationName
- Required
- 1-200 characters

### StationId
- Optional
- Max 50 characters
- Must be unique across all stations

### RouteName
- Required for creation
- Must reference existing route
- Max 100 characters

### GPS Coordinates
- Latitude: -90 to 90 (inclusive)
- Longitude: -180 to 180 (inclusive)
- Stored as strings to preserve precision

### Sequence
- Positive integer (≥ 1)
- Auto-assigned if not provided
- Unique per route (not globally)

## Error Handling

### Common Errors
- **400** - Validation error (invalid GPS, missing required fields)
- **404** - Station not found / Route not found
- **409** - Duplicate StationId
- **403** - Insufficient permissions

### Error Response Format
```json
{
  "success": false,
  "error": {
    "message": "Route 'Route-999' not found. Cannot create station for non-existent route.",
    "statusCode": 404
  }
}
```

## Logging

All operations are logged with Winston:
- Debug: Request parameters
- Info: Successful operations
- Warn: Validation failures
- Error: Exceptions and database errors

## Testing Checklist

- [ ] List all stations with pagination
- [ ] Search stations by name
- [ ] Filter stations by route
- [ ] Get station by ID
- [ ] Get station by custom StationId
- [ ] Get stations for specific route
- [ ] Create station with valid data
- [ ] Create station without GPS (optional fields)
- [ ] Create station with invalid GPS (should fail)
- [ ] Create station for non-existent route (should fail)
- [ ] Create duplicate StationId (should fail)
- [ ] Update station details
- [ ] Reorder stations on route
- [ ] Delete station (admin only)
- [ ] Non-admin delete attempt (should fail with 403)

## Integration Points

### Depends On
- ✅ Route Management Module (foreign key)
- ✅ Authentication Module (JWT, authorization)

### Required By
- ⏳ GPS Data Management Module
- ⏳ Display Configuration Module
- ⏳ Hardware Integration (real-time GPS)

## Next Steps

1. ✅ Authentication module complete
2. ✅ Route management complete
3. ✅ Station management complete
4. ⏭️ GPS Data Management Module
5. ⏭️ Display Configuration Module
6. ⏭️ Slogan Management Module
7. ⏭️ Group Management Module

---

**Status:** ✅ Complete  
**Date:** May 26, 2026  
**Version:** 1.0.0