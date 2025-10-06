# Migration Guide: Database to MariaDB

## Overview

This guide outlines the migration strategy for converting the AAIE database from MongoDB to MariaDB, preparing for future "Ontrack" integration. The migration will maintain all existing functionality while leveraging MariaDB's ACID compliance, SQL capabilities, and enterprise-grade features.

## Migration Objectives

- **Database Technology**: MongoDB → MariaDB 10.9+
- **Ontrack Integration**: Prepare for seamless integration with Ontrack platform
- **Data Integrity**: Maintain all existing data and relationships
- **Performance**: Leverage MariaDB's optimization features
- **Enterprise Ready**: Align with enterprise database standards

## Current vs Target Architecture

### Current Database (MongoDB)

```
MongoDB 6.0+
├── Collections (Documents)
│   ├── users
│   ├── assignments
│   ├── submissions
│   └── evaluations
├── Mongoose ODM
├── Document-based Storage
└── NoSQL Queries
```

### Target Database (MariaDB)

```
MariaDB 10.9+
├── Tables (Relational)
│   ├── users
│   ├── assignments
│   ├── submissions
│   ├── evaluations
│   └── audit_logs
├── ActiveRecord ORM
├── ACID Compliance
└── SQL Queries
```

## Migration Strategy

### Phase 1: Database Design and Schema

1. **Relational Schema Design**
2. **Table Structure Definition**
3. **Index Strategy**
4. **Foreign Key Relationships**
5. **Data Type Mapping**

### Phase 2: Migration Tools and Scripts

1. **Data Export from MongoDB**
2. **Data Transformation Scripts**
3. **Data Import to MariaDB**
4. **Data Validation Scripts**
5. **Migration Rollback Procedures**

### Phase 3: Application Integration

1. **ActiveRecord Model Updates**
2. **Query Optimization**
3. **Transaction Management**
4. **Connection Pooling**
5. **Performance Tuning**

### Phase 4: Testing and Validation

1. **Data Integrity Testing**
2. **Performance Testing**
3. **Application Testing**
4. **Backup and Recovery Testing**
5. **Disaster Recovery Testing**

### Phase 5: Production Migration

1. **Pre-migration Backup**
2. **Production Migration**
3. **Post-migration Validation**
4. **Performance Monitoring**
5. **Documentation Updates**

## Detailed Migration Plan

### 1. Database Schema Design

#### User Table

```sql
-- users table
CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    encrypted_password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role ENUM('educator', 'admin') DEFAULT 'educator',
    institution VARCHAR(255),
    reset_password_token VARCHAR(255),
    reset_password_sent_at TIMESTAMP NULL,
    remember_created_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
    INDEX idx_users_email (email),
    INDEX idx_users_role (role),
    INDEX idx_users_reset_token (reset_password_token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

#### Assignment Table

```sql
-- assignments table
CREATE TABLE assignments (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    unit_code VARCHAR(100) NOT NULL,
    description TEXT,
    due_at TIMESTAMP NOT NULL,
    status ENUM('active', 'closed') DEFAULT 'active',
    user_id BIGINT UNSIGNED NOT NULL,
    prompt_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_assignments_user_id (user_id),
    INDEX idx_assignments_status (status),
    INDEX idx_assignments_due_at (due_at),
    INDEX idx_assignments_user_status (user_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

#### Submission Table

```sql
-- submissions table
CREATE TABLE submissions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    assignment_id BIGINT UNSIGNED NOT NULL,
    student_id VARCHAR(100) NOT NULL,
    student_name VARCHAR(255),
    content LONGTEXT,
    status ENUM('draft', 'submitted', 'reviewed', 'needs_followup', 'archived') DEFAULT 'draft',
    chat_log LONGTEXT,
    submitted_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
    FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
    INDEX idx_submissions_assignment_id (assignment_id),
    INDEX idx_submissions_status (status),
    INDEX idx_submissions_student_id (student_id),
    INDEX idx_submissions_assignment_status (assignment_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

#### Evaluation Table

```sql
-- evaluations table
CREATE TABLE evaluations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    submission_id BIGINT UNSIGNED NOT NULL,
    classification ENUM('human', 'ai', 'hybrid') NOT NULL,
    confidence DECIMAL(3,2) NOT NULL CHECK (confidence >= 0.00 AND confidence <= 1.00),
    rubric_scores JSON,
    llm_feedback TEXT,
    teacher_notes TEXT,
    user_id BIGINT UNSIGNED,
    evaluation_history JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_evaluations_submission_id (submission_id),
    INDEX idx_evaluations_classification (classification),
    INDEX idx_evaluations_confidence (confidence),
    INDEX idx_evaluations_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

#### Active Storage Tables

```sql
-- Active Storage tables for file attachments
CREATE TABLE active_storage_blobs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    key VARCHAR(255) NOT NULL UNIQUE,
    filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(255),
    metadata TEXT,
    service_name VARCHAR(255) NOT NULL,
    byte_size BIGINT UNSIGNED NOT NULL,
    checksum VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
    INDEX idx_active_storage_blobs_key (key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE active_storage_attachments (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    record_type VARCHAR(255) NOT NULL,
    record_id BIGINT UNSIGNED NOT NULL,
    blob_id BIGINT UNSIGNED NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
    INDEX idx_active_storage_attachments_record (record_type, record_id),
    INDEX idx_active_storage_attachments_blob_id (blob_id),
    UNIQUE KEY index_active_storage_attachments_uniqueness (record_type, record_id, name, blob_id),
    FOREIGN KEY (blob_id) REFERENCES active_storage_blobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

#### Audit Log Table

```sql
-- audit_logs table for tracking changes
CREATE TABLE audit_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    auditable_type VARCHAR(255) NOT NULL,
    auditable_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED,
    action ENUM('create', 'update', 'delete') NOT NULL,
    changes JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
    INDEX idx_audit_logs_auditable (auditable_type, auditable_id),
    INDEX idx_audit_logs_user_id (user_id),
    INDEX idx_audit_logs_action (action),
    INDEX idx_audit_logs_created_at (created_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2. Data Migration Scripts

#### MongoDB Export Script

```javascript
// scripts/export-mongodb.js
const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/aaie';
const OUTPUT_DIR = './migration-data';

async function exportCollection(collection, filename) {
  const client = new MongoClient(MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db('aaie');
    const coll = db.collection(collection);
  
    const documents = await coll.find({}).toArray();
  
    // Create output directory if it doesn't exist
    if (!fs.existsSync(OUTPUT_DIR)) {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }
  
    // Write to JSON file
    const outputPath = path.join(OUTPUT_DIR, `${filename}.json`);
    fs.writeFileSync(outputPath, JSON.stringify(documents, null, 2));
  
    console.log(`Exported ${documents.length} documents from ${collection} to ${outputPath}`);
  } finally {
    await client.close();
  }
}

async function exportAllCollections() {
  const collections = ['users', 'assignments', 'submissions', 'evaluations'];
  
  for (const collection of collections) {
    await exportCollection(collection, collection);
  }
  
  console.log('Export completed successfully');
}

exportAllCollections().catch(console.error);
```

#### Data Transformation Script

```ruby
# scripts/transform-data.rb
require 'json'
require 'date'

class DataTransformer
  def initialize(input_dir, output_dir)
    @input_dir = input_dir
    @output_dir = output_dir
    @transformations = {
      'users' => method(:transform_user),
      'assignments' => method(:transform_assignment),
      'submissions' => method(:transform_submission),
      'evaluations' => method(:transform_evaluation)
    }
  end

  def transform_all
    @transformations.each do |collection, transformer|
      input_file = File.join(@input_dir, "#{collection}.json")
      output_file = File.join(@output_dir, "#{collection}_transformed.json")
    
      if File.exist?(input_file)
        data = JSON.parse(File.read(input_file))
        transformed_data = data.map(&transformer)
      
        File.write(output_file, JSON.pretty_generate(transformed_data))
        puts "Transformed #{collection}: #{data.length} records"
      else
        puts "Warning: #{input_file} not found"
      end
    end
  end

  private

  def transform_user(doc)
    {
      id: doc['_id']['$oid'],
      email: doc['email'],
      encrypted_password: doc['password'], # Will be re-encrypted
      name: doc['name'],
      role: doc['role'],
      institution: doc['institution'],
      created_at: parse_timestamp(doc['created_at']),
      updated_at: parse_timestamp(doc['updated_at'])
    }
  end

  def transform_assignment(doc)
    {
      id: doc['_id']['$oid'],
      title: doc['title'],
      unit_code: doc['unit_code'],
      description: doc['description'],
      due_at: parse_timestamp(doc['due_at']),
      status: doc['status'],
      user_id: doc['owner_id']['$oid'],
      prompt_text: doc['prompt_text'],
      created_at: parse_timestamp(doc['created_at']),
      updated_at: parse_timestamp(doc['updated_at'])
    }
  end

  def transform_submission(doc)
    {
      id: doc['_id']['$oid'],
      assignment_id: doc['assignment_id']['$oid'],
      student_id: doc['student_id'],
      student_name: doc['student_name'],
      content: doc['content'],
      status: doc['status'],
      chat_log: doc['chat_log'],
      submitted_at: parse_timestamp(doc['submitted_at']),
      created_at: parse_timestamp(doc['created_at']),
      updated_at: parse_timestamp(doc['updated_at'])
    }
  end

  def transform_evaluation(doc)
    {
      id: doc['_id']['$oid'],
      submission_id: doc['submission_id']['$oid'],
      classification: doc['classification'].downcase,
      confidence: doc['confidence'].to_f,
      rubric_scores: doc['rubric_scores'],
      llm_feedback: doc['llm_feedback'],
      teacher_notes: doc['teacher_notes'],
      user_id: doc['evaluated_by'] ? doc['evaluated_by']['$oid'] : nil,
      evaluation_history: doc['evaluation_history'],
      created_at: parse_timestamp(doc['created_at']),
      updated_at: parse_timestamp(doc['updated_at'])
    }
  end

  def parse_timestamp(timestamp)
    return nil unless timestamp
  
    if timestamp.is_a?(Hash) && timestamp['$date']
      Time.at(timestamp['$date']['$numberLong'].to_i / 1000).utc
    elsif timestamp.is_a?(String)
      Time.parse(timestamp).utc
    else
      timestamp
    end
  end
end

# Usage
transformer = DataTransformer.new('./migration-data', './migration-data/transformed')
transformer.transform_all
```

#### MariaDB Import Script

```ruby
# scripts/import-mariadb.rb
require 'mysql2'
require 'json'
require 'bcrypt'

class MariaDBImporter
  def initialize(connection_params)
    @client = Mysql2::Client.new(connection_params)
    @imported_counts = {}
  end

  def import_all
    import_users
    import_assignments
    import_submissions
    import_evaluations
  
    puts "\nImport Summary:"
    @imported_counts.each do |table, count|
      puts "#{table}: #{count} records imported"
    end
  end

  private

  def import_users
    data = load_json_data('users_transformed.json')
    return unless data

    data.each do |user_data|
      # Re-encrypt password for Rails
      encrypted_password = BCrypt::Password.create('default_password')
    
      query = <<~SQL
        INSERT INTO users (id, email, encrypted_password, name, role, institution, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      SQL
    
      @client.prepare(query).execute(
        user_data[:id],
        user_data[:email],
        encrypted_password,
        user_data[:name],
        user_data[:role],
        user_data[:institution],
        user_data[:created_at],
        user_data[:updated_at]
      )
    end
  
    @imported_counts['users'] = data.length
    puts "Imported #{data.length} users"
  end

  def import_assignments
    data = load_json_data('assignments_transformed.json')
    return unless data

    data.each do |assignment_data|
      query = <<~SQL
        INSERT INTO assignments (id, title, unit_code, description, due_at, status, user_id, prompt_text, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      SQL
    
      @client.prepare(query).execute(
        assignment_data[:id],
        assignment_data[:title],
        assignment_data[:unit_code],
        assignment_data[:description],
        assignment_data[:due_at],
        assignment_data[:status],
        assignment_data[:user_id],
        assignment_data[:prompt_text],
        assignment_data[:created_at],
        assignment_data[:updated_at]
      )
    end
  
    @imported_counts['assignments'] = data.length
    puts "Imported #{data.length} assignments"
  end

  def import_submissions
    data = load_json_data('submissions_transformed.json')
    return unless data

    data.each do |submission_data|
      query = <<~SQL
        INSERT INTO submissions (id, assignment_id, student_id, student_name, content, status, chat_log, submitted_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      SQL
    
      @client.prepare(query).execute(
        submission_data[:id],
        submission_data[:assignment_id],
        submission_data[:student_id],
        submission_data[:student_name],
        submission_data[:content],
        submission_data[:status],
        submission_data[:chat_log],
        submission_data[:submitted_at],
        submission_data[:created_at],
        submission_data[:updated_at]
      )
    end
  
    @imported_counts['submissions'] = data.length
    puts "Imported #{data.length} submissions"
  end

  def import_evaluations
    data = load_json_data('evaluations_transformed.json')
    return unless data

    data.each do |evaluation_data|
      query = <<~SQL
        INSERT INTO evaluations (id, submission_id, classification, confidence, rubric_scores, llm_feedback, teacher_notes, user_id, evaluation_history, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      SQL
    
      @client.prepare(query).execute(
        evaluation_data[:id],
        evaluation_data[:submission_id],
        evaluation_data[:classification],
        evaluation_data[:confidence],
        evaluation_data[:rubric_scores]&.to_json,
        evaluation_data[:llm_feedback],
        evaluation_data[:teacher_notes],
        evaluation_data[:user_id],
        evaluation_data[:evaluation_history]&.to_json,
        evaluation_data[:created_at],
        evaluation_data[:updated_at]
      )
    end
  
    @imported_counts['evaluations'] = data.length
    puts "Imported #{data.length} evaluations"
  end

  def load_json_data(filename)
    file_path = File.join('./migration-data/transformed', filename)
    return nil unless File.exist?(file_path)
  
    JSON.parse(File.read(file_path), symbolize_names: true)
  end
end

# Usage
connection_params = {
  host: 'localhost',
  username: 'aaie',
  password: 'password',
  database: 'aaie_production'
}

importer = MariaDBImporter.new(connection_params)
importer.import_all
```

### 3. Data Validation Scripts

#### Data Integrity Validation

```ruby
# scripts/validate-migration.rb
require 'mysql2'
require 'json'

class MigrationValidator
  def initialize(connection_params)
    @client = Mysql2::Client.new(connection_params)
  end

  def validate_all
    validate_users
    validate_assignments
    validate_submissions
    validate_evaluations
    validate_relationships
    validate_data_consistency
  end

  private

  def validate_users
    puts "\n=== Validating Users ==="
  
    # Check for duplicate emails
    result = @client.query("SELECT email, COUNT(*) as count FROM users GROUP BY email HAVING count > 1")
    if result.count > 0
      puts "Found duplicate emails:"
      result.each { |row| puts "  #{row['email']}: #{row['count']} occurrences" }
    else
      puts "No duplicate emails found"
    end
  
    # Check for required fields
    result = @client.query("SELECT COUNT(*) as count FROM users WHERE email IS NULL OR name IS NULL")
    if result.first['count'] > 0
      puts "Found users with missing required fields: #{result.first['count']}"
    else
      puts "All users have required fields"
    end
  
    # Check role values
    result = @client.query("SELECT role, COUNT(*) as count FROM users GROUP BY role")
    puts "User roles distribution:"
    result.each { |row| puts "  #{row['role']}: #{row['count']}" }
  end

  def validate_assignments
    puts "\n=== Validating Assignments ==="
  
    # Check for orphaned assignments
    result = @client.query("SELECT COUNT(*) as count FROM assignments a LEFT JOIN users u ON a.user_id = u.id WHERE u.id IS NULL")
    if result.first['count'] > 0
      puts "Found orphaned assignments: #{result.first['count']}"
    else
      puts "No orphaned assignments found"
    end
  
    # Check status values
    result = @client.query("SELECT status, COUNT(*) as count FROM assignments GROUP BY status")
    puts "Assignment status distribution:"
    result.each { |row| puts "  #{row['status']}: #{row['count']}" }
  end

  def validate_submissions
    puts "\n=== Validating Submissions ==="
  
    # Check for orphaned submissions
    result = @client.query("SELECT COUNT(*) as count FROM submissions s LEFT JOIN assignments a ON s.assignment_id = a.id WHERE a.id IS NULL")
    if result.first['count'] > 0
      puts "Found orphaned submissions: #{result.first['count']}"
    else
      puts "No orphaned submissions found"
    end
  
    # Check status values
    result = @client.query("SELECT status, COUNT(*) as count FROM submissions GROUP BY status")
    puts "Submission status distribution:"
    result.each { |row| puts "  #{row['status']}: #{row['count']}" }
  end

  def validate_evaluations
    puts "\n=== Validating Evaluations ==="
  
    # Check for orphaned evaluations
    result = @client.query("SELECT COUNT(*) as count FROM evaluations e LEFT JOIN submissions s ON e.submission_id = s.id WHERE s.id IS NULL")
    if result.first['count'] > 0
      puts " Found orphaned evaluations: #{result.first['count']}"
    else
      puts " No orphaned evaluations found"
    end
  
    # Check classification values
    result = @client.query("SELECT classification, COUNT(*) as count FROM evaluations GROUP BY classification")
    puts " Evaluation classification distribution:"
    result.each { |row| puts "  #{row['classification']}: #{row['count']}" }
  
    # Check confidence values
    result = @client.query("SELECT MIN(confidence) as min_conf, MAX(confidence) as max_conf, AVG(confidence) as avg_conf FROM evaluations")
    row = result.first
    puts " Confidence range: #{row['min_conf']} - #{row['max_conf']} (avg: #{row['avg_conf'].round(3)})"
  end

  def validate_relationships
    puts "\n=== Validating Relationships ==="
  
    # Check assignment-submission relationships
    result = @client.query("SELECT a.id, COUNT(s.id) as submission_count FROM assignments a LEFT JOIN submissions s ON a.id = s.assignment_id GROUP BY a.id")
    total_assignments = result.count
    assignments_with_submissions = result.count { |row| row['submission_count'] > 0 }
  
    puts " Assignment-Submission relationships:"
    puts "  Total assignments: #{total_assignments}"
    puts "  Assignments with submissions: #{assignments_with_submissions}"
  
    # Check submission-evaluation relationships
    result = @client.query("SELECT s.id, COUNT(e.id) as evaluation_count FROM submissions s LEFT JOIN evaluations e ON s.id = e.submission_id GROUP BY s.id")
    total_submissions = result.count
    submissions_with_evaluations = result.count { |row| row['evaluation_count'] > 0 }
  
    puts "  Submission-Evaluation relationships:"
    puts "  Total submissions: #{total_submissions}"
    puts "  Submissions with evaluations: #{submissions_with_evaluations}"
  end

  def validate_data_consistency
    puts "\n=== Validating Data Consistency ==="
  
    # Check for future dates
    result = @client.query("SELECT COUNT(*) as count FROM assignments WHERE due_at > NOW() + INTERVAL 1 YEAR")
    if result.first['count'] > 0
      puts "  Found assignments with due dates more than 1 year in the future: #{result.first['count']}"
    else
      puts "No assignments with unrealistic future due dates"
    end
  
    # Check for old submissions
    result = @client.query("SELECT COUNT(*) as count FROM submissions WHERE created_at < '2020-01-01'")
    if result.first['count'] > 0
      puts "Found submissions older than 2020: #{result.first['count']}"
    else
      puts "No submissions older than 2020"
    end
  
    # Check JSON fields
    result = @client.query("SELECT COUNT(*) as count FROM evaluations WHERE JSON_VALID(rubric_scores) = 0 AND rubric_scores IS NOT NULL")
    if result.first['count'] > 0
      puts "Found invalid JSON in rubric_scores: #{result.first['count']}"
    else
      puts "All rubric_scores JSON is valid"
    end
  end
end

# Usage
connection_params = {
  host: 'localhost',
  username: 'aaie',
  password: 'password',
  database: 'aaie_production'
}

validator = MigrationValidator.new(connection_params)
validator.validate_all
```

### 4. Performance Optimization

#### Index Optimization

```sql
-- Additional indexes for performance
-- Users table indexes
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_users_updated_at ON users(updated_at);

-- Assignments table indexes
CREATE INDEX idx_assignments_created_at ON assignments(created_at);
CREATE INDEX idx_assignments_updated_at ON assignments(updated_at);
CREATE INDEX idx_assignments_title ON assignments(title);
CREATE INDEX idx_assignments_unit_code ON assignments(unit_code);

-- Submissions table indexes
CREATE INDEX idx_submissions_created_at ON submissions(created_at);
CREATE INDEX idx_submissions_updated_at ON submissions(updated_at);
CREATE INDEX idx_submissions_submitted_at ON submissions(submitted_at);

-- Evaluations table indexes
CREATE INDEX idx_evaluations_created_at ON evaluations(created_at);
CREATE INDEX idx_evaluations_updated_at ON evaluations(updated_at);

-- Composite indexes for common queries
CREATE INDEX idx_assignments_user_due ON assignments(user_id, due_at);
CREATE INDEX idx_submissions_assignment_status_created ON submissions(assignment_id, status, created_at);
CREATE INDEX idx_evaluations_submission_classification ON evaluations(submission_id, classification);
```

#### Query Optimization

```sql
-- Optimized queries for common operations

-- Get assignments with submission counts
SELECT 
    a.*,
    COUNT(s.id) as submission_count,
    COUNT(e.id) as evaluated_count
FROM assignments a
LEFT JOIN submissions s ON a.id = s.assignment_id
LEFT JOIN evaluations e ON s.id = e.submission_id
WHERE a.user_id = ?
GROUP BY a.id
ORDER BY a.created_at DESC;

-- Get submissions with evaluation details
SELECT 
    s.*,
    e.classification,
    e.confidence,
    e.rubric_scores,
    e.llm_feedback
FROM submissions s
LEFT JOIN evaluations e ON s.id = e.submission_id
WHERE s.assignment_id = ?
ORDER BY s.created_at DESC;

-- Get user statistics
SELECT 
    u.id,
    u.name,
    u.email,
    COUNT(DISTINCT a.id) as assignment_count,
    COUNT(DISTINCT s.id) as submission_count,
    COUNT(DISTINCT e.id) as evaluation_count
FROM users u
LEFT JOIN assignments a ON u.id = a.user_id
LEFT JOIN submissions s ON a.id = s.assignment_id
LEFT JOIN evaluations e ON s.id = e.submission_id
WHERE u.id = ?
GROUP BY u.id;
```

### 5. Backup and Recovery

#### Backup Script

```bash
#!/bin/bash
# scripts/backup-mariadb.sh

# Configuration
DB_HOST="localhost"
DB_USER="aaie"
DB_PASS="password"
DB_NAME="aaie_production"
BACKUP_DIR="/backups/mariadb"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/aaie_backup_${DATE}.sql"

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

# Create backup
echo "Creating backup: $BACKUP_FILE"
mysqldump -h $DB_HOST -u $DB_USER -p$DB_PASS \
    --single-transaction \
    --routines \
    --triggers \
    --events \
    --hex-blob \
    --complete-insert \
    $DB_NAME > $BACKUP_FILE

# Compress backup
gzip $BACKUP_FILE
echo "Backup compressed: ${BACKUP_FILE}.gz"

# Remove backups older than 30 days
find $BACKUP_DIR -name "aaie_backup_*.sql.gz" -mtime +30 -delete
echo "Old backups cleaned up"

echo "Backup completed successfully"
```

#### Recovery Script

```bash
#!/bin/bash
# scripts/restore-mariadb.sh

# Configuration
DB_HOST="localhost"
DB_USER="aaie"
DB_PASS="password"
DB_NAME="aaie_production"
BACKUP_FILE="$1"

if [ -z "$BACKUP_FILE" ]; then
    echo "Usage: $0 <backup_file>"
    exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
    echo "Backup file not found: $BACKUP_FILE"
    exit 1
fi

# Decompress if needed
if [[ $BACKUP_FILE == *.gz ]]; then
    echo "Decompressing backup file..."
    gunzip -c $BACKUP_FILE > /tmp/restore.sql
    RESTORE_FILE="/tmp/restore.sql"
else
    RESTORE_FILE="$BACKUP_FILE"
fi

# Restore database
echo "Restoring database from: $RESTORE_FILE"
mysql -h $DB_HOST -u $DB_USER -p$DB_PASS $DB_NAME < $RESTORE_FILE

# Clean up temporary file
if [ "$RESTORE_FILE" != "$BACKUP_FILE" ]; then
    rm $RESTORE_FILE
fi

echo "Database restored successfully"
```

### 6. Monitoring and Maintenance

#### Performance Monitoring

```sql
-- Performance monitoring queries

-- Check slow queries
SELECT 
    query_time,
    lock_time,
    rows_sent,
    rows_examined,
    sql_text
FROM mysql.slow_log
WHERE start_time > DATE_SUB(NOW(), INTERVAL 1 DAY)
ORDER BY query_time DESC
LIMIT 10;

-- Check table sizes
SELECT 
    table_name,
    ROUND(((data_length + index_length) / 1024 / 1024), 2) AS 'Size (MB)',
    table_rows
FROM information_schema.tables
WHERE table_schema = 'aaie_production'
ORDER BY (data_length + index_length) DESC;

-- Check index usage
SELECT 
    table_name,
    index_name,
    cardinality,
    ROUND((cardinality / table_rows) * 100, 2) AS 'Selectivity %'
FROM information_schema.statistics s
JOIN information_schema.tables t ON s.table_name = t.table_name
WHERE s.table_schema = 'aaie_production'
ORDER BY table_name, cardinality DESC;
```

#### Maintenance Scripts

```sql
-- Weekly maintenance tasks

-- Analyze tables for query optimization
ANALYZE TABLE users, assignments, submissions, evaluations;

-- Optimize tables to reclaim space
OPTIMIZE TABLE users, assignments, submissions, evaluations;

-- Update table statistics
UPDATE mysql.innodb_table_stats 
SET last_update = NOW() 
WHERE database_name = 'aaie_production';

-- Clean up old audit logs (keep 1 year)
DELETE FROM audit_logs 
WHERE created_at < DATE_SUB(NOW(), INTERVAL 1 YEAR);
```

## Migration Timeline

### Week 1: Database Design and Schema

- [ ] Relational schema design
- [ ] Table structure definition
- [ ] Index strategy planning
- [ ] Foreign key relationships
- [ ] Data type mapping

### Week 2: Migration Tools Development

- [ ] MongoDB export scripts
- [ ] Data transformation scripts
- [ ] MariaDB import scripts
- [ ] Data validation scripts
- [ ] Migration rollback procedures

### Week 3: Testing and Validation

- [ ] Test migration on development data
- [ ] Data integrity validation
- [ ] Performance testing
- [ ] Application integration testing
- [ ] Backup and recovery testing

### Week 4: Production Migration

- [ ] Pre-migration backup
- [ ] Production migration execution
- [ ] Post-migration validation
- [ ] Performance monitoring
- [ ] Documentation updates

## Risk Mitigation

### 1. Data Loss Prevention

- **Comprehensive Backups**: Full database backups before migration
- **Incremental Migration**: Migrate data in batches
- **Data Validation**: Extensive validation at each step
- **Rollback Plan**: Ability to revert to MongoDB if needed

### 2. Performance Risks

- **Index Strategy**: Proper indexing for query performance
- **Query Optimization**: Optimize common queries
- **Connection Pooling**: Proper connection management
- **Monitoring**: Continuous performance monitoring

### 3. Business Continuity

- **Parallel Systems**: Run both systems during transition
- **Gradual Migration**: Migrate features incrementally
- **User Communication**: Clear communication about changes
- **Support Plan**: Enhanced support during migration

## Success Metrics

### 1. Data Integrity Metrics

- **Data Completeness**: 100% data migration success
- **Data Accuracy**: 100% data validation success
- **Relationship Integrity**: All foreign key relationships intact
- **Data Consistency**: No data inconsistencies

### 2. Performance Metrics

- **Query Performance**: < 100ms for common queries
- **Database Size**: Optimized storage usage
- **Concurrent Users**: Support for expected load
- **Uptime**: 99.9% availability

### 3. Business Metrics

- **Feature Parity**: 100% feature compatibility
- **User Experience**: No degradation in user experience
- **Development Velocity**: Improved development speed
- **Maintenance Cost**: Reduced maintenance overhead

## Ontrack Integration Benefits

### 1. Enterprise Features

- **ACID Compliance**: Full transaction support
- **SQL Standard**: Standard SQL queries and operations
- **Enterprise Security**: Advanced security features
- **Scalability**: Better horizontal and vertical scaling

### 2. Integration Capabilities

- **Standard APIs**: RESTful APIs with SQL backend
- **Data Export**: Easy data export and reporting
- **Third-party Integration**: Better third-party tool integration
- **Analytics**: Advanced analytics and reporting capabilities

### 3. Maintenance Benefits

- **Standard Tools**: Use of standard database tools
- **Backup/Recovery**: Standard backup and recovery procedures
- **Monitoring**: Standard monitoring and alerting tools
- **Documentation**: Standard database documentation

## Conclusion

This migration guide provides a comprehensive roadmap for transitioning the AAIE database from MongoDB to MariaDB. The migration will result in a more robust, scalable, and enterprise-ready database system that aligns with Ontrack integration requirements.

The relational model provides better data integrity, ACID compliance, and standard SQL capabilities while maintaining all existing functionality. The focus on performance optimization, comprehensive testing, and enterprise patterns will position the database for long-term success and seamless integration with the Ontrack platform.

The migration process is designed to minimize risk through comprehensive backup strategies, extensive validation, and gradual rollout procedures. The result will be a more maintainable, performant, and enterprise-ready database system.

---

**MariaDB Migration Guide** - Preparing AAIE for enterprise-grade database management and Ontrack integration.
