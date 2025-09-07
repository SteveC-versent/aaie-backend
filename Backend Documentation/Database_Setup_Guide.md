# AAIE Backend Database Setup Guide

## Overview
This guide explains how to set up and configure the database for the AAIE backend application. The application supports both in-memory (for development/testing) and persistent MongoDB databases.

## Table of Contents

- [Database Options](#database-options)
- [Environment Configuration](#environment-configuration)
- [MongoDB Installation](#mongodb-installation)
- [Database Schema](#database-schema)
- [Data Models](#data-models)
- [Database Operations](#database-operations)
- [Migration Scripts](#migration-scripts)
- [Backup and Recovery](#backup-and-recovery)
- [Performance Optimization](#performance-optimization)
- [Troubleshooting](#troubleshooting)

## Database Options

### 1. In-Memory Database (Development/Testing)
- **Use Case**: Development, testing, demos
- **Pros**: No setup required, isolated data, fast startup
- **Cons**: Data lost on server restart, not suitable for production
- **Configuration**: Set `USE_IN_MEMORY_DB=true` in `.env`

### 2. Persistent MongoDB Database (Production/Development)
- **Use Case**: Production, development with persistent data
- **Pros**: Data persists, scalable, production-ready
- **Cons**: Requires MongoDB installation and setup
- **Configuration**: Set `USE_IN_MEMORY_DB=false` in `.env`

## Environment Configuration

The application uses environment variables for database configuration. Create or update your `.env` file:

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
  - Docker: `mongodb://mongo:27017/aaie`

- **`USE_IN_MEMORY_DB`**: Database type selection
  - `true`: Use in-memory database
  - `false`: Use persistent MongoDB database

## MongoDB Installation & Setup

### macOS (using Homebrew)

1. **Install MongoDB Community Edition**:
   ```bash
   brew tap mongodb/brew
   brew install mongodb-community
   ```

2. **Start MongoDB Service**:
   ```bash
   brew services start mongodb-community
   ```

3. **Verify Installation**:
   ```bash
   mongod --version
   mongosh --eval "db.runCommand('ping')"
   ```

### Ubuntu/Debian

1. **Import MongoDB GPG Key**:
   ```bash
   wget -qO - https://www.mongodb.org/static/pgp/server-8.0.asc | sudo apt-key add -
   ```

2. **Add MongoDB Repository**:
   ```bash
   echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/8.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-8.0.list
   ```

3. **Install MongoDB**:
   ```bash
   sudo apt-get update
   sudo apt-get install -y mongodb-org
   ```

4. **Start MongoDB Service**:
   ```bash
   sudo systemctl start mongod
   sudo systemctl enable mongod
   ```

### Windows

1. **Download MongoDB Community Server** from [MongoDB Download Center](https://www.mongodb.com/try/download/community)
2. **Run the installer** and follow the setup wizard
3. **Start MongoDB Service**:
   ```cmd
   net start MongoDB
   ```

### Docker (Alternative)

If you prefer using Docker:

1. **Create docker-compose.yml**:
   ```yaml
   version: '3.8'
   services:
     mongo:
       image: mongo:8.0
       ports:
         - "27017:27017"
       volumes:
         - mongo_data:/data/db
       environment:
         MONGO_INITDB_DATABASE: aaie
   
   volumes:
     mongo_data:
   ```

2. **Start MongoDB**:
   ```bash
   docker-compose up -d mongo
   ```

3. **Update .env**:
   ```env
   MONGODB_URI=mongodb://localhost:27017/aaie
   ```

## Database Schema

The application creates the following collections automatically:

### Users Collection
```javascript
{
  _id: ObjectId,
  email: String (unique, required),
  password: String (hashed, required),
  name: String (required),
  role: String (enum: ['teacher', 'admin']),
  institution: String,
  profile_picture: String,
  isActive: Boolean,
  lastLogin: Date,
  created_at: Date,
  updated_at: Date
}
```

### Assignments Collection
```javascript
{
  _id: ObjectId,
  title: String (required),
  unit_code: String (required),
  description: String,
  due_at: Date (required),
  owner_id: ObjectId (ref: User),
  prompt_text: String,
  rubric_criteria: Object,
  isPublished: Boolean,
  maxSubmissions: Number,
  created_at: Date,
  updated_at: Date
}
```

### Submissions Collection
```javascript
{
  _id: ObjectId,
  assignment_id: ObjectId (ref: Assignment),
  student_id: String (required),
  student_name: String,
  content: String,
  file_url: String,
  status: String (enum: ['draft', 'submitted', 'reviewed', 'needs_followup', 'archived']),
  chat_log: String,
  prompt_text: String,
  submitted_at: Date,
  reviewed_at: Date,
  reviewed_by: ObjectId (ref: User),
  created_at: Date,
  updated_at: Date
}
```

### Evaluations Collection
```javascript
{
  _id: ObjectId,
  submission_id: ObjectId (ref: Submission, unique),
  classification: String (enum: ['Human', 'AI', 'Hybrid']),
  confidence: Number,
  rubric_scores: Object,
  llm_feedback: String,
  teacher_notes: String,
  evaluation_history: Array,
  published_at: Date,
  evaluated_by: ObjectId (ref: User),
  created_at: Date,
  updated_at: Date
}
```

### Files Collection
```javascript
{
  _id: ObjectId,
  filename: String (required),
  original_name: String (required),
  mime_type: String (required),
  size: Number (required),
  uploaded_by: ObjectId (ref: User),
  assignment_id: ObjectId (ref: Assignment),
  submission_id: ObjectId (ref: Submission),
  file_path: String (required),
  isPublic: Boolean,
  download_count: Number,
  created_at: Date,
  updated_at: Date
}
```

## Database Management

### Viewing Data

1. **Connect to MongoDB**:
   ```bash
   mongosh aaie
   ```

2. **View Collections**:
   ```javascript
   show collections
   ```

3. **Query Data**:
   ```javascript
   // View all users
   db.users.find().pretty()
   
   // View all assignments
   db.assignments.find().pretty()
   
   // View all submissions
   db.submissions.find().pretty()
   
   // View all evaluations
   db.evaluations.find().pretty()
   ```

### Backup and Restore

1. **Create Backup**:
   ```bash
   mongodump --db aaie --out ./backup
   ```

2. **Restore Backup**:
   ```bash
   mongorestore --db aaie ./backup/aaie
   ```

### Database Reset

1. **Drop Database**:
   ```bash
   mongosh --eval "use aaie; db.dropDatabase()"
   ```

2. **Or connect and drop**:
   ```bash
   mongosh aaie --eval "db.dropDatabase()"
   ```

## Troubleshooting

### Common Issues

1. **Connection Refused**:
   - Ensure MongoDB service is running
   - Check if port 27017 is available
   - Verify firewall settings

2. **Authentication Failed**:
   - Check MongoDB connection string
   - Verify username/password if using Atlas
   - Ensure database exists

3. **Permission Denied**:
   - Check file permissions for data directory
   - Run MongoDB with appropriate user permissions

### Service Management

**macOS**:
```bash
# Start MongoDB
brew services start mongodb-community

# Stop MongoDB
brew services stop mongodb-community

# Restart MongoDB
brew services restart mongodb-community

# Check status
brew services list | grep mongodb
```

**Ubuntu/Debian**:
```bash
# Start MongoDB
sudo systemctl start mongod

# Stop MongoDB
sudo systemctl stop mongod

# Restart MongoDB
sudo systemctl restart mongod

# Check status
sudo systemctl status mongod
```

**Windows**:
```cmd
# Start MongoDB
net start MongoDB

# Stop MongoDB
net stop MongoDB
```

## Production Considerations

1. **Security**:
   - Enable authentication
   - Use SSL/TLS connections
   - Restrict network access
   - Regular security updates

2. **Performance**:
   - Create appropriate indexes
   - Monitor query performance
   - Use connection pooling
   - Consider read replicas

3. **Backup**:
   - Regular automated backups
   - Test restore procedures
   - Off-site backup storage

4. **Monitoring**:
   - Database health monitoring
   - Performance metrics
   - Error logging
   - Alert systems

## Development Workflow

1. **Start MongoDB**:
   ```bash
   brew services start mongodb-community
   ```

2. **Configure Environment**:
   ```bash
   # Edit .env file
   USE_IN_MEMORY_DB=false
   MONGODB_URI=mongodb://localhost:27017/aaie
   ```

3. **Start Backend**:
   ```bash
   npm run build
   node dist/server.js
   ```

4. **Verify Connection**:
   ```bash
   curl http://localhost:4000/health
   ```

The application will automatically create the database and collections when it first connects to MongoDB.
