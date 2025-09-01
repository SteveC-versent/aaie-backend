# AAIE Backend

A Node.js/TypeScript backend API for the AAIE (AI-Assisted Instructional Evaluation) platform.

## Features

- **User Management**: Registration, authentication, profile management
- **Assignment Management**: Create, read, update, delete assignments
- **Submission Management**: Handle student submissions with AI evaluation
- **AI Integration**: Mock LLM APIs for classification and feedback
- **Database**: Persistent MongoDB storage with automatic schema creation
- **API Documentation**: Comprehensive API documentation and interactive testing

## Quick Start

### Prerequisites

- Node.js 18+ 
- MongoDB 8.0+
- npm or yarn

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd aaie_technical/backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start MongoDB**:
   ```bash
   # macOS
   brew services start mongodb-community
   
   # Ubuntu/Debian
   sudo systemctl start mongod
   
   # Windows
   net start MongoDB
   ```

5. **Build and start the server**:
   ```bash
   npm run build
   node dist/server.js
   ```

6. **Verify the server is running**:
   ```bash
   curl http://localhost:4000/health
   ```

## Database Setup

The application supports two database modes:

### In-Memory Database (Development/Testing)
- No setup required
- Data lost on server restart
- Configure with `USE_IN_MEMORY_DB=true` in `.env`

### Persistent MongoDB Database (Production/Development)
- Data persists across restarts
- Requires MongoDB installation
- Configure with `USE_IN_MEMORY_DB=false` in `.env`

For detailed database setup instructions, see [DATABASE_SETUP.md](./DATABASE_SETUP.md).

## Database Management

Use the provided database management script for common operations:

```bash
# View database collections
./scripts/db-manage.sh collections

# View data in a collection
./scripts/db-manage.sh view-data users

# Backup database
./scripts/db-manage.sh backup

# Restore database
./scripts/db-manage.sh restore

# Reset database (delete all data)
./scripts/db-manage.sh reset

# Show database statistics
./scripts/db-manage.sh stats

# Create database indexes
./scripts/db-manage.sh indexes
```

## Environment Variables

Create a `.env` file in the backend directory:

```env
# Database Configuration
MONGODB_URI=mongodb://localhost:27017/aaie
USE_IN_MEMORY_DB=false

# Server Configuration
PORT=4000
CORS_ORIGIN=http://localhost:5173
```

### Environment Variables Explained

- **`MONGODB_URI`**: MongoDB connection string
  - Local: `mongodb://localhost:27017/aaie`
  - Atlas: `mongodb+srv://username:password@cluster.mongodb.net/aaie`
- **`USE_IN_MEMORY_DB`**: Database type selection
  - `true`: Use in-memory database
  - `false`: Use persistent MongoDB database
- **`PORT`**: Server port (default: 4000)
- **`CORS_ORIGIN`**: Frontend origin for CORS

## API Documentation

### Interactive Testing
Visit `http://localhost:4000` for interactive API testing.

### Complete Documentation
See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for comprehensive API documentation.

### Quick API Examples

```bash
# Register a user
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User","role":"teacher"}'

# Login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Create assignment (use token from login)
curl -X POST http://localhost:4000/api/assignments \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Assignment","unit_code":"TEST101","description":"Test description","due_at":"2025-12-31"}'
```

## Development

### Scripts

```bash
# Build TypeScript
npm run build

# Start development server (with auto-reload)
npm run dev

# Start production server
npm start

# Run tests
npm test

# Lint code
npm run lint
```

### Project Structure

```
backend/
├── src/
│   ├── server.ts          # Main server file
│   ├── ai-service.ts      # AI service integration
│   ├── middleware/        # Express middleware
│   ├── routes/           # API routes
│   └── types/            # TypeScript type definitions
├── dist/                 # Compiled JavaScript
├── scripts/              # Database management scripts
├── .env                  # Environment variables
├── package.json          # Dependencies and scripts
└── README.md            # This file
```

### Database Schema

The application automatically creates the following collections:

- **users**: User accounts and profiles
- **assignments**: Course assignments
- **submissions**: Student submissions
- **evaluations**: AI and teacher evaluations
- **files**: File uploads and metadata

For detailed schema information, see [DATABASE_SETUP.md](./DATABASE_SETUP.md).

## Production Deployment

### Requirements

1. **MongoDB**: Set up a production MongoDB instance (Atlas recommended)
2. **Environment**: Configure production environment variables
3. **Process Manager**: Use PM2 or similar for process management
4. **Reverse Proxy**: Use Nginx or similar for load balancing

### Environment Configuration

```env
# Production environment variables
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/aaie
USE_IN_MEMORY_DB=false
PORT=4000
CORS_ORIGIN=https://yourdomain.com
NODE_ENV=production
```

### Deployment Steps

1. **Build the application**:
   ```bash
   npm run build
   ```

2. **Set up environment variables**:
   ```bash
   # Create production .env file
   cp .env.example .env.production
   # Edit with production values
   ```

3. **Start the server**:
   ```bash
   NODE_ENV=production node dist/server.js
   ```

4. **Use a process manager**:
   ```bash
   # Install PM2
   npm install -g pm2
   
   # Start with PM2
   pm2 start dist/server.js --name aaie-backend
   
   # Save PM2 configuration
   pm2 save
   pm2 startup
   ```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**:
   - Ensure MongoDB is running
   - Check connection string in `.env`
   - Verify network connectivity

2. **Port Already in Use**:
   - Change PORT in `.env`
   - Kill existing process: `lsof -ti:4000 | xargs kill -9`

3. **Build Errors**:
   - Clear node_modules: `rm -rf node_modules && npm install`
   - Check TypeScript errors: `npm run build`

4. **Database Issues**:
   - Use database management script: `./scripts/db-manage.sh help`
   - Check MongoDB logs
   - Verify database permissions

### Logs

- **Application logs**: Check console output
- **MongoDB logs**: Check MongoDB service logs
- **System logs**: Check system service logs

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions:
- Check the documentation
- Review the API documentation
- Open an issue on GitHub
