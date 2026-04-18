# SemiAutoRecon Web Backend

Node.js/Express backend for the SemiAutoRecon web interface. This service acts as an API gateway between the React frontend and the SemiAutoRecon microservice.

## Features

- REST API for scan management
- Request validation and error handling
- Communication with SemiAutoRecon microservice
- Rate limiting and security middleware
- Logging with Winston
- CORS support
- In-memory scan history (upgrade to database for production)

## Installation

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

3. Configure environment variables:
```env
PORT=3001
MICROSERVICE_URL=http://localhost:8000
NODE_ENV=development
LOG_LEVEL=info
FRONTEND_URL=http://localhost:3000
```

## Running

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

## API Endpoints

### POST /api/scans
Start a new scan.

**Request Body:**
```json
{
  "target": "192.168.1.1",
  "tags": "default",
  "verbosity": 1,
  "timeout": 3600
}
```

**Response:**
```json
{
  "scanId": "uuid",
  "status": "running",
  "message": "Scan started successfully"
}
```

### GET /api/scans/:scanId/status
Get the status of a scan.

**Response:**
```json
{
  "scan_id": "uuid",
  "status": "running",
  "progress": {
    "percentage": 45,
    "current_phase": "Port scanning",
    "open_ports_found": 3
  }
}
```

### GET /api/scans/:scanId/results
Get the results of a completed scan.

**Response:**
```json
{
  "scan_id": "uuid",
  "target": "192.168.1.1",
  "status": "completed",
  "results": {
    "discovered_services": [...],
    "summary": {...}
  }
}
```

### DELETE /api/scans/:scanId
Cancel a running scan.

### GET /api/scans/history
Get scan history.

**Query Parameters:**
- `limit`: Number of scans to return (default: 10)
- `offset`: Offset for pagination (default: 0)

## Architecture

```
React Frontend
    ↓ HTTP
Node.js Backend (this service)
    ↓ HTTP
SemiAutoRecon Microservice (Python/FastAPI)
    ↓ Subprocess
SemiAutoRecon CLI
```

## Dependencies

- **express**: Web framework
- **axios**: HTTP client for microservice communication
- **joi**: Request validation
- **helmet**: Security middleware
- **cors**: CORS handling
- **express-rate-limit**: Rate limiting
- **winston**: Logging
- **uuid**: Unique ID generation

## Development

### Testing
```bash
npm test
```

### Linting
```bash
npm run lint
```

## Production Deployment

1. Set `NODE_ENV=production`
2. Use a process manager like PM2
3. Set up reverse proxy (nginx)
4. Configure environment variables
5. Enable HTTPS

## Error Handling

The backend includes comprehensive error handling:
- Validation errors (400)
- Not found errors (404)
- Internal server errors (500)
- Rate limiting (429)

All errors are logged and returned in a consistent JSON format.

## Security

- Helmet for security headers
- Rate limiting to prevent abuse
- Input validation with Joi
- CORS configuration
- Error message sanitization in production

## Future Enhancements

- Database integration (PostgreSQL/MongoDB)
- Authentication and authorization
- WebSocket support for real-time updates
- Caching layer (Redis)
- API documentation (Swagger)
- Monitoring and metrics