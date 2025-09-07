#!/bin/bash

# AAIE Database Management Script
# This script provides easy commands for managing the MongoDB database

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Database name
DB_NAME="aaie"

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "${BLUE}=== $1 ===${NC}"
}

# Function to check if MongoDB is running
check_mongodb() {
    if ! mongosh --eval "db.runCommand('ping')" > /dev/null 2>&1; then
        print_error "MongoDB is not running. Please start MongoDB first."
        echo "On macOS: brew services start mongodb-community"
        echo "On Ubuntu: sudo systemctl start mongod"
        echo "On Windows: net start MongoDB"
        exit 1
    fi
    print_status "MongoDB is running"
}

# Function to start MongoDB
start_mongodb() {
    print_header "Starting MongoDB"
    
    if command -v brew > /dev/null 2>&1; then
        # macOS
        brew services start mongodb-community
        print_status "MongoDB started via Homebrew"
    elif command -v systemctl > /dev/null 2>&1; then
        # Linux
        sudo systemctl start mongod
        sudo systemctl enable mongod
        print_status "MongoDB started via systemctl"
    else
        print_error "Could not determine how to start MongoDB on this system"
        exit 1
    fi
    
    # Wait a moment for MongoDB to start
    sleep 2
    check_mongodb
}

# Function to stop MongoDB
stop_mongodb() {
    print_header "Stopping MongoDB"
    
    if command -v brew > /dev/null 2>&1; then
        # macOS
        brew services stop mongodb-community
        print_status "MongoDB stopped via Homebrew"
    elif command -v systemctl > /dev/null 2>&1; then
        # Linux
        sudo systemctl stop mongod
        print_status "MongoDB stopped via systemctl"
    else
        print_error "Could not determine how to stop MongoDB on this system"
        exit 1
    fi
}

# Function to check MongoDB status
status_mongodb() {
    print_header "MongoDB Status"
    
    if command -v brew > /dev/null 2>&1; then
        # macOS
        brew services list | grep mongodb
    elif command -v systemctl > /dev/null 2>&1; then
        # Linux
        sudo systemctl status mongod
    else
        print_error "Could not determine MongoDB status on this system"
        exit 1
    fi
}

# Function to view database collections
view_collections() {
    print_header "Database Collections"
    check_mongodb
    
    mongosh $DB_NAME --eval "
        print('Collections in database: ' + db.getName());
        print('========================');
        db.getCollectionNames().forEach(function(collection) {
            var count = db.getCollection(collection).countDocuments();
            print(collection + ': ' + count + ' documents');
        });
    "
}

# Function to view data in collections
view_data() {
    local collection=$1
    
    if [ -z "$collection" ]; then
        print_error "Please specify a collection name"
        echo "Usage: $0 view-data <collection_name>"
        echo "Available collections: users, assignments, submissions, evaluations, files"
        exit 1
    fi
    
    print_header "Viewing data in collection: $collection"
    check_mongodb
    
    mongosh $DB_NAME --eval "
        print('Data in collection: $collection');
        print('========================');
        db.$collection.find().pretty();
    "
}

# Function to backup database
backup_database() {
    local backup_dir=${1:-"./backup"}
    
    print_header "Backing up database"
    check_mongodb
    
    mkdir -p "$backup_dir"
    mongodump --db $DB_NAME --out "$backup_dir"
    print_status "Database backed up to $backup_dir"
}

# Function to restore database
restore_database() {
    local backup_dir=${1:-"./backup"}
    
    print_header "Restoring database"
    check_mongodb
    
    if [ ! -d "$backup_dir/$DB_NAME" ]; then
        print_error "Backup directory not found: $backup_dir/$DB_NAME"
        exit 1
    fi
    
    mongorestore --db $DB_NAME "$backup_dir/$DB_NAME"
    print_status "Database restored from $backup_dir"
}

# Function to reset database
reset_database() {
    print_header "Resetting database"
    check_mongodb
    
    print_warning "This will delete all data in the $DB_NAME database!"
    read -p "Are you sure you want to continue? (y/N): " -n 1 -r
    echo
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        mongosh $DB_NAME --eval "db.dropDatabase()"
        print_status "Database $DB_NAME has been reset"
    else
        print_status "Database reset cancelled"
    fi
}

# Function to create indexes
create_indexes() {
    print_header "Creating database indexes"
    check_mongodb
    
    mongosh $DB_NAME --eval "
        // Users collection indexes
        db.users.createIndex({ email: 1 }, { unique: true });
        db.users.createIndex({ role: 1 });
        
        // Assignments collection indexes
        db.assignments.createIndex({ owner_id: 1 });
        db.assignments.createIndex({ unit_code: 1 });
        db.assignments.createIndex({ isPublished: 1 });
        
        // Submissions collection indexes
        db.submissions.createIndex({ assignment_id: 1 });
        db.submissions.createIndex({ student_id: 1 });
        db.submissions.createIndex({ status: 1 });
        db.submissions.createIndex({ reviewed_by: 1 });
        
        // Evaluations collection indexes
        db.evaluations.createIndex({ submission_id: 1 }, { unique: true });
        db.evaluations.createIndex({ evaluated_by: 1 });
        
        // Files collection indexes
        db.files.createIndex({ uploaded_by: 1 });
        db.files.createIndex({ assignment_id: 1 });
        db.files.createIndex({ submission_id: 1 });
        
        print('All indexes created successfully');
    "
    
    print_status "Database indexes created"
}

# Function to show database stats
show_stats() {
    print_header "Database Statistics"
    check_mongodb
    
    mongosh $DB_NAME --eval "
        print('Database: ' + db.getName());
        print('========================');
        
        var collections = db.getCollectionNames();
        collections.forEach(function(collection) {
            var count = db.getCollection(collection).countDocuments();
            var size = db.getCollection(collection).stats().size;
            print(collection + ': ' + count + ' documents (' + (size/1024).toFixed(2) + ' KB)');
        });
        
        print('========================');
        var totalSize = db.stats().dataSize;
        print('Total database size: ' + (totalSize/1024/1024).toFixed(2) + ' MB');
    "
}

# Function to show help
show_help() {
    print_header "AAIE Database Management Script"
    echo "Usage: $0 <command> [options]"
    echo ""
    echo "Commands:"
    echo "  start              Start MongoDB service"
    echo "  stop               Stop MongoDB service"
    echo "  status             Show MongoDB service status"
    echo "  check              Check if MongoDB is running"
    echo "  collections        View all collections and document counts"
    echo "  view-data <coll>   View data in a specific collection"
    echo "  backup [dir]       Backup database (default: ./backup)"
    echo "  restore [dir]      Restore database (default: ./backup)"
    echo "  reset              Reset database (delete all data)"
    echo "  indexes            Create database indexes"
    echo "  stats              Show database statistics"
    echo "  help               Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 start"
    echo "  $0 view-data users"
    echo "  $0 backup ./my-backup"
    echo "  $0 reset"
}

# Main script logic
case "${1:-help}" in
    start)
        start_mongodb
        ;;
    stop)
        stop_mongodb
        ;;
    status)
        status_mongodb
        ;;
    check)
        check_mongodb
        ;;
    collections)
        view_collections
        ;;
    view-data)
        view_data "$2"
        ;;
    backup)
        backup_database "$2"
        ;;
    restore)
        restore_database "$2"
        ;;
    reset)
        reset_database
        ;;
    indexes)
        create_indexes
        ;;
    stats)
        show_stats
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        print_error "Unknown command: $1"
        echo ""
        show_help
        exit 1
        ;;
esac
