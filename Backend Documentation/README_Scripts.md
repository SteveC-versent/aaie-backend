# Scripts Directory

## Overview

The `scripts` directory contains utility scripts for database management and administrative tasks for the AAIE backend application. This directory is designed to support the current MongoDB-based system and will be updated when migrating to MariaDB.

## Current Scripts

### db-manage.sh
**Purpose**: Comprehensive MongoDB database management script with multiple operations.

**Features**:
- Start/stop MongoDB service
- Database connection testing
- View collections and data
- Backup and restore operations
- Database reset and cleanup
- Index creation and management
- Database statistics and monitoring

**Usage**:
```bash
# Make script executable
chmod +x scripts/db-manage.sh

# Start MongoDB service
./scripts/db-manage.sh start

# Check MongoDB status
./scripts/db-manage.sh status

# View all collections
./scripts/db-manage.sh collections

# View data in specific collection
./scripts/db-manage.sh view-data users

# Backup database
./scripts/db-manage.sh backup

# Restore database
./scripts/db-manage.sh restore ./backup

# Reset database (WARNING: deletes all data)
./scripts/db-manage.sh reset

# Create database indexes
./scripts/db-manage.sh indexes

# Show database statistics
./scripts/db-manage.sh stats

# Show help
./scripts/db-manage.sh help
```

**Available Commands**:
- `start` - Start MongoDB service
- `stop` - Stop MongoDB service
- `status` - Show MongoDB service status
- `check` - Check if MongoDB is running
- `collections` - View all collections and document counts
- `view-data <collection>` - View data in a specific collection
- `backup [directory]` - Backup database (default: ./backup)
- `restore [directory]` - Restore database (default: ./backup)
- `reset` - Reset database (delete all data)
- `indexes` - Create database indexes
- `stats` - Show database statistics
- `help` - Show help message

## Database Collections

The AAIE system uses the following MongoDB collections:

- **users** - User accounts and authentication data
- **assignments** - Assignment definitions and metadata
- **submissions** - Student submissions and content
- **evaluations** - AI evaluation results and rubric scores
- **files** - File attachments and uploads

## Index Management

The script automatically creates the following indexes for optimal performance:

### Users Collection
- `email` (unique)
- `role`

### Assignments Collection
- `owner_id`
- `unit_code`
- `isPublished`

### Submissions Collection
- `assignment_id`
- `student_id`
- `status`
- `reviewed_by`

### Evaluations Collection
- `submission_id` (unique)
- `evaluated_by`

### Files Collection
- `uploaded_by`
- `assignment_id`
- `submission_id`

## Environment Requirements

### Prerequisites
- MongoDB installed and configured
- `mongosh` command-line tool
- `mongodump` and `mongorestore` utilities
- Bash shell environment

### MongoDB Installation
```bash
# macOS (using Homebrew)
brew tap mongodb/brew
brew install mongodb-community

# Ubuntu/Debian
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org

# Windows
# Download and install from https://www.mongodb.com/try/download/community
```

## Common Operations

### Development Setup
```bash
# Start MongoDB
./scripts/db-manage.sh start

# Check connection
./scripts/db-manage.sh check

# Create indexes
./scripts/db-manage.sh indexes

# View collections
./scripts/db-manage.sh collections
```

### Data Management
```bash
# Backup before making changes
./scripts/db-manage.sh backup

# View specific data
./scripts/db-manage.sh view-data assignments

# Reset database (development only)
./scripts/db-manage.sh reset

# Restore from backup
./scripts/db-manage.sh restore ./backup
```

### Monitoring
```bash
# Check database statistics
./scripts/db-manage.sh stats

# View all collections
./scripts/db-manage.sh collections

# Check MongoDB service status
./scripts/db-manage.sh status
```

## Migration to MariaDB

When migrating to MariaDB (as outlined in the migration guides), this scripts directory will be updated to include:

- MariaDB connection and management scripts
- Data migration utilities
- SQL-based backup and restore scripts
- Database schema management tools

The current MongoDB scripts will be preserved for reference and rollback purposes.

## Troubleshooting

### Common Issues

#### MongoDB Not Running
```bash
# Check status
./scripts/db-manage.sh status

# Start MongoDB
./scripts/db-manage.sh start

# Check connection
./scripts/db-manage.sh check
```

#### Permission Issues
```bash
# Make script executable
chmod +x scripts/db-manage.sh

# Check MongoDB permissions
sudo systemctl status mongod
```

#### Connection Issues
```bash
# Check MongoDB configuration
cat /etc/mongod.conf

# Check MongoDB logs
tail -f /var/log/mongodb/mongod.log
```

### Error Messages

- **"MongoDB is not running"** - Start MongoDB service using `./scripts/db-manage.sh start`
- **"Permission denied"** - Make script executable with `chmod +x scripts/db-manage.sh`
- **"Command not found"** - Install MongoDB and ensure `mongosh` is in PATH
- **"Database not found"** - The database will be created automatically when first accessed

## Security Considerations

- **Backup Encryption**: Consider encrypting backups for sensitive data
- **Access Control**: Ensure proper MongoDB authentication is configured
- **Network Security**: Use MongoDB's built-in security features
- **Data Privacy**: Follow data protection regulations when handling user data

## Integration with AAIE System

The database management script integrates with the AAIE system through:

- **Environment Variables**: Uses `MONGODB_URI` from environment configuration
- **Database Schema**: Aligns with AAIE's data models and relationships
- **Index Strategy**: Optimizes queries used by the AAIE application
- **Backup Strategy**: Supports AAIE's data protection requirements

## Future Enhancements

Planned improvements for the scripts directory:

1. **Automated Backups**: Scheduled backup functionality
2. **Data Validation**: Enhanced data integrity checking
3. **Performance Monitoring**: Database performance metrics
4. **Migration Tools**: Utilities for future database migrations
5. **Cloud Integration**: Support for MongoDB Atlas and cloud deployments

---

**Scripts Directory** - Database management utilities for the AAIE backend system.