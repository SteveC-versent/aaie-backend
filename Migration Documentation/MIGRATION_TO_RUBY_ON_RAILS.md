# Migration Guide: Backend to Ruby on Rails with Grape Framework

## Overview

This guide outlines the migration strategy for converting the AAIE backend from Node.js/Express to Ruby on Rails with Grape Framework, preparing for future "Ontrack" integration. The migration will maintain all existing functionality while leveraging Rails' convention-over-configuration approach and Grape's API-first design.

## Migration Objectives

- **Technology Stack**: Node.js/Express → Ruby on Rails 7 + Grape Framework
- **Ontrack Integration**: Prepare for seamless integration with Ontrack platform
- **Feature Parity**: Maintain all existing AAIE functionality
- **Performance**: Leverage Rails' optimization features and caching
- **Enterprise Ready**: Align with enterprise development standards

## Current vs Target Architecture

### Current Stack (Node.js/Express)

```
Node.js + TypeScript
├── Express.js (Web Framework)
├── MongoDB + Mongoose (Database)
├── JWT (Authentication)
├── Multer (File Upload)
├── pdf2json (PDF Processing)
└── Custom Services (AI Integration)
```

### Target Stack (Ruby on Rails + Grape)

```
Ruby on Rails 7 + Grape
├── Rails API (Web Framework)
├── MariaDB + ActiveRecord (Database)
├── Devise + JWT (Authentication)
├── Active Storage (File Upload)
├── PDF-Reader (PDF Processing)
└── Custom Services (AI Integration)
```

## Migration Strategy

### Phase 1: Project Setup and Foundation

1. **Rails 7 API Application Setup**
2. **Grape Framework Integration**
3. **MariaDB Configuration**
4. **Authentication Setup**
5. **Development Environment Configuration**

### Phase 2: Core Infrastructure

1. **Database Models and Migrations**
2. **API Routes and Controllers**
3. **Authentication and Authorization**
4. **File Upload System**
5. **Error Handling and Logging**

### Phase 3: Feature Migration

1. **User Management**
2. **Assignment Management**
3. **PDF Submission Processing**
4. **AI Evaluation Integration**
5. **Reporting and Analytics**

### Phase 4: Integration and Testing

1. **API Integration Testing**
2. **Performance Optimization**
3. **Security Hardening**
4. **Ontrack Integration Preparation**

### Phase 5: Deployment and Monitoring

1. **Production Deployment**
2. **Monitoring and Logging**
3. **Performance Monitoring**
4. **Documentation Updates**

## Detailed Migration Plan

### 1. Project Setup

#### Rails 7 API Application

```bash
# Create new Rails API application
rails new aaie-backend --api --database=mysql --skip-test --skip-system-test

# Navigate to project
cd aaie-backend

# Add Grape gem
echo "gem 'grape'" >> Gemfile
echo "gem 'grape-entity'" >> Gemfile
echo "gem 'grape-swagger'" >> Gemfile
echo "gem 'grape-swagger-ui'" >> Gemfile

# Add other required gems
echo "gem 'devise'" >> Gemfile
echo "gem 'devise-jwt'" >> Gemfile
echo "gem 'active_storage'" >> Gemfile
echo "gem 'pdf-reader'" >> Gemfile
echo "gem 'sidekiq'" >> Gemfile
echo "gem 'redis'" >> Gemfile
echo "gem 'rack-cors'" >> Gemfile

# Install gems
bundle install

# Generate initial configuration
rails generate devise:install
rails generate devise User
```

#### Grape Framework Integration

```ruby
# config/routes.rb
Rails.application.routes.draw do
  mount Aaie::API => '/api'
  mount GrapeSwaggerRails::Engine => '/swagger'
end

# app/api/aaie/api.rb
module Aaie
  class API < Grape::API
    version 'v1', using: :path
    format :json
    prefix :api

    # CORS configuration
    before do
      header['Access-Control-Allow-Origin'] = '*'
      header['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
      header['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    end

    # Mount API modules
    mount Aaie::Auth
    mount Aaie::Assignments
    mount Aaie::Submissions
    mount Aaie::Reports
    mount Aaie::Health

    # Swagger documentation
    add_swagger_documentation(
      info: {
        title: 'AAIE API',
        description: 'Artificial Assessment Intelligence for Educators API',
        version: '1.0.0'
      },
      mount_path: '/swagger_doc',
      hide_documentation_path: true
    )
  end
end
```

#### MariaDB Configuration

```yaml
# config/database.yml
default: &default
  adapter: mysql2
  encoding: utf8mb4
  pool: <%= ENV.fetch("RAILS_MAX_THREADS") { 5 } %>
  username: <%= ENV.fetch("DATABASE_USERNAME") { "root" } %>
  password: <%= ENV.fetch("DATABASE_PASSWORD") { "" } %>
  host: <%= ENV.fetch("DATABASE_HOST") { "localhost" } %>
  port: <%= ENV.fetch("DATABASE_PORT") { 3306 } %>

development:
  <<: *default
  database: aaie_development

test:
  <<: *default
  database: aaie_test

production:
  <<: *default
  database: aaie_production
  username: aaie
  password: <%= ENV['DATABASE_PASSWORD'] %>
  host: <%= ENV['DATABASE_HOST'] %>
  port: <%= ENV['DATABASE_PORT'] %>
```

### 2. Database Models and Migrations

#### User Model

```ruby
# app/models/user.rb
class User < ApplicationRecord
  devise :database_authenticatable, :registerable,
         :recoverable, :rememberable, :validatable,
         :jwt_authenticatable, jwt_revocation_strategy: JwtDenylist

  has_many :assignments, dependent: :destroy
  has_many :submissions, dependent: :destroy
  has_many :evaluations, dependent: :destroy

  enum role: { educator: 0, admin: 1 }

  validates :name, presence: true
  validates :email, presence: true, uniqueness: true
  validates :role, presence: true

  def jwt_payload
    {
      sub: id,
      email: email,
      role: role,
      exp: 7.days.from_now.to_i
    }
  end
end

# db/migrate/20240101000001_create_users.rb
class CreateUsers < ActiveRecord::Migration[7.0]
  def change
    create_table :users do |t|
      t.string :email, null: false, default: ""
      t.string :encrypted_password, null: false, default: ""
      t.string :name, null: false
      t.integer :role, default: 0
      t.string :institution
      t.string :reset_password_token
      t.datetime :reset_password_sent_at
      t.datetime :remember_created_at
      t.timestamps
    end

    add_index :users, :email, unique: true
    add_index :users, :reset_password_token, unique: true
  end
end
```

#### Assignment Model

```ruby
# app/models/assignment.rb
class Assignment < ApplicationRecord
  belongs_to :user
  has_many :submissions, dependent: :destroy

  validates :title, presence: true
  validates :unit_code, presence: true
  validates :due_at, presence: true
  validates :status, presence: true

  enum status: { active: 0, closed: 1 }

  scope :by_status, ->(status) { where(status: status) }
  scope :by_user, ->(user_id) { where(user_id: user_id) }
  scope :due_soon, -> { where('due_at <= ?', 7.days.from_now) }

  def submission_count
    submissions.count
  end

  def reviewed_submissions_count
    submissions.joins(:evaluation).count
  end
end

# db/migrate/20240101000002_create_assignments.rb
class CreateAssignments < ActiveRecord::Migration[7.0]
  def change
    create_table :assignments do |t|
      t.string :title, null: false
      t.string :unit_code, null: false
      t.text :description
      t.datetime :due_at, null: false
      t.integer :status, default: 0
      t.references :user, null: false, foreign_key: true
      t.text :prompt_text
      t.timestamps
    end

    add_index :assignments, :status
    add_index :assignments, :due_at
    add_index :assignments, [:user_id, :status]
  end
end
```

#### Submission Model

```ruby
# app/models/submission.rb
class Submission < ApplicationRecord
  belongs_to :assignment
  has_one :evaluation, dependent: :destroy
  has_one_attached :pdf_file

  validates :student_id, presence: true
  validates :status, presence: true

  enum status: { draft: 0, submitted: 1, reviewed: 2, needs_followup: 3, archived: 4 }

  scope :by_status, ->(status) { where(status: status) }
  scope :by_assignment, ->(assignment_id) { where(assignment_id: assignment_id) }
  scope :recent, -> { order(created_at: :desc) }

  def has_pdf?
    pdf_file.attached?
  end

  def pdf_filename
    pdf_file.filename.to_s if has_pdf?
  end

  def pdf_size
    pdf_file.byte_size if has_pdf?
  end
end

# db/migrate/20240101000003_create_submissions.rb
class CreateSubmissions < ActiveRecord::Migration[7.0]
  def change
    create_table :submissions do |t|
      t.references :assignment, null: false, foreign_key: true
      t.string :student_id, null: false
      t.string :student_name
      t.text :content
      t.integer :status, default: 0
      t.text :chat_log
      t.datetime :submitted_at
      t.timestamps
    end

    add_index :submissions, :status
    add_index :submissions, :student_id
    add_index :submissions, [:assignment_id, :status]
  end
end
```

#### Evaluation Model

```ruby
# app/models/evaluation.rb
class Evaluation < ApplicationRecord
  belongs_to :submission
  belongs_to :user, optional: true

  validates :classification, presence: true
  validates :confidence, presence: true, numericality: { in: 0.0..1.0 }

  enum classification: { human: 0, ai: 1, hybrid: 2 }

  # Rubric scores as JSON
  serialize :rubric_scores, JSON

  scope :by_classification, ->(classification) { where(classification: classification) }
  scope :high_confidence, -> { where('confidence >= ?', 0.8) }

  def rubric_score_for(criterion)
    rubric_scores&.dig(criterion)
  end

  def overall_rubric_score
    return 'average' unless rubric_scores.present?
  
    scores = rubric_scores.values
    average_score = scores.sum / scores.length.to_f
  
    case average_score
    when 0.8..1.0 then 'excellent'
    when 0.6..0.8 then 'good'
    when 0.4..0.6 then 'average'
    when 0.2..0.4 then 'needs_improvement'
    else 'poor'
    end
  end
end

# db/migrate/20240101000004_create_evaluations.rb
class CreateEvaluations < ActiveRecord::Migration[7.0]
  def change
    create_table :evaluations do |t|
      t.references :submission, null: false, foreign_key: true
      t.integer :classification, null: false
      t.decimal :confidence, precision: 3, scale: 2, null: false
      t.json :rubric_scores
      t.text :llm_feedback
      t.text :teacher_notes
      t.references :user, null: true, foreign_key: true
      t.json :evaluation_history
      t.timestamps
    end

    add_index :evaluations, :classification
    add_index :evaluations, :confidence
  end
end
```

### 3. API Controllers with Grape

#### Authentication API

```ruby
# app/api/aaie/auth.rb
module Aaie
  class Auth < Grape::API
    resource :auth do
      desc 'User login'
      params do
        requires :email, type: String, desc: 'User email'
        requires :password, type: String, desc: 'User password'
      end
      post :login do
        user = User.find_for_database_authentication(email: params[:email])
      
        if user&.valid_password?(params[:password])
          token = user.generate_jwt
          {
            user: UserEntity.represent(user),
            token: token
          }
        else
          error!('Invalid email or password', 401)
        end
      end

      desc 'User registration'
      params do
        requires :email, type: String, desc: 'User email'
        requires :password, type: String, desc: 'User password'
        requires :name, type: String, desc: 'User name'
        optional :institution, type: String, desc: 'User institution'
      end
      post :register do
        user = User.new(
          email: params[:email],
          password: params[:password],
          name: params[:name],
          institution: params[:institution],
          role: :educator
        )

        if user.save
          token = user.generate_jwt
          {
            user: UserEntity.represent(user),
            token: token
          }
        else
          error!(user.errors.full_messages.join(', '), 422)
        end
      end

      desc 'Get current user profile'
      get :profile do
        authenticate_user!
        UserEntity.represent(current_user)
      end

      desc 'Update user profile'
      params do
        optional :name, type: String, desc: 'User name'
        optional :institution, type: String, desc: 'User institution'
      end
      put :profile do
        authenticate_user!
      
        if current_user.update(declared(params, include_missing: false))
          UserEntity.represent(current_user)
        else
          error!(current_user.errors.full_messages.join(', '), 422)
        end
      end
    end
  end
end
```

#### Assignments API

```ruby
# app/api/aaie/assignments.rb
module Aaie
  class Assignments < Grape::API
    resource :assignments do
      desc 'Get all assignments'
      params do
        optional :status, type: String, desc: 'Filter by status'
        optional :page, type: Integer, desc: 'Page number'
        optional :per_page, type: Integer, desc: 'Items per page'
      end
      get do
        authenticate_user!
      
        assignments = current_user.assignments.includes(:submissions)
        assignments = assignments.by_status(params[:status]) if params[:status]
        assignments = assignments.page(params[:page]).per(params[:per_page] || 10)
      
        {
          assignments: AssignmentEntity.represent(assignments),
          pagination: {
            current_page: assignments.current_page,
            total_pages: assignments.total_pages,
            total_count: assignments.total_count
          }
        }
      end

      desc 'Get assignment by ID'
      params do
        requires :id, type: Integer, desc: 'Assignment ID'
      end
      get ':id' do
        authenticate_user!
        assignment = current_user.assignments.find(params[:id])
        AssignmentEntity.represent(assignment)
      end

      desc 'Create new assignment'
      params do
        requires :title, type: String, desc: 'Assignment title'
        requires :unit_code, type: String, desc: 'Unit code'
        optional :description, type: String, desc: 'Assignment description'
        requires :due_at, type: DateTime, desc: 'Due date'
        optional :prompt_text, type: String, desc: 'Prompt text'
      end
      post do
        authenticate_user!
      
        assignment = current_user.assignments.build(declared(params))
      
        if assignment.save
          AssignmentEntity.represent(assignment)
        else
          error!(assignment.errors.full_messages.join(', '), 422)
        end
      end

      desc 'Update assignment'
      params do
        requires :id, type: Integer, desc: 'Assignment ID'
        optional :title, type: String, desc: 'Assignment title'
        optional :unit_code, type: String, desc: 'Unit code'
        optional :description, type: String, desc: 'Assignment description'
        optional :due_at, type: DateTime, desc: 'Due date'
        optional :status, type: String, desc: 'Assignment status'
        optional :prompt_text, type: String, desc: 'Prompt text'
      end
      put ':id' do
        authenticate_user!
        assignment = current_user.assignments.find(params[:id])
      
        if assignment.update(declared(params, include_missing: false))
          AssignmentEntity.represent(assignment)
        else
          error!(assignment.errors.full_messages.join(', '), 422)
        end
      end

      desc 'Delete assignment'
      params do
        requires :id, type: Integer, desc: 'Assignment ID'
      end
      delete ':id' do
        authenticate_user!
        assignment = current_user.assignments.find(params[:id])
        assignment.destroy
        { message: 'Assignment deleted successfully' }
      end
    end
  end
end
```

#### PDF Submission API

```ruby
# app/api/aaie/submissions.rb
module Aaie
  class Submissions < Grape::API
    resource :pdf_submission do
      desc 'Upload PDF submission'
      params do
        requires :pdf, type: File, desc: 'PDF file'
        requires :assignment_id, type: Integer, desc: 'Assignment ID'
        requires :student_id, type: String, desc: 'Student ID'
        requires :student_name, type: String, desc: 'Student name'
        requires :domain, type: String, desc: 'Domain'
      end
      post :submit do
        authenticate_user!
      
        assignment = current_user.assignments.find(params[:assignment_id])
      
        # Create submission
        submission = assignment.submissions.build(
          student_id: params[:student_id],
          student_name: params[:student_name],
          status: :submitted,
          submitted_at: Time.current
        )
      
        if submission.save
          # Attach PDF file
          submission.pdf_file.attach(params[:pdf])
        
          # Process PDF and evaluate
          PdfProcessingJob.perform_later(submission.id, params[:domain])
        
          {
            submission: SubmissionEntity.represent(submission),
            message: 'PDF uploaded successfully'
          }
        else
          error!(submission.errors.full_messages.join(', '), 422)
        end
      end

      desc 'Get PDF submission details'
      params do
        requires :id, type: Integer, desc: 'Submission ID'
      end
      get ':id' do
        authenticate_user!
        submission = Submission.joins(:assignment)
                              .where(assignments: { user_id: current_user.id })
                              .find(params[:id])
        SubmissionEntity.represent(submission)
      end
    end
  end
end
```

### 4. Background Jobs

#### PDF Processing Job

```ruby
# app/jobs/pdf_processing_job.rb
class PdfProcessingJob < ApplicationJob
  queue_as :default

  def perform(submission_id, domain)
    submission = Submission.find(submission_id)
  
    begin
      # Extract text from PDF
      extracted_text = extract_pdf_text(submission.pdf_file)
    
      # Update submission with extracted content
      submission.update(content: extracted_text)
    
      # Evaluate with AI
      evaluation = evaluate_with_ai(extracted_text, domain)
    
      # Create evaluation record
      submission.create_evaluation!(
        classification: evaluation[:classification],
        confidence: evaluation[:confidence],
        rubric_scores: evaluation[:rubric_scores],
        llm_feedback: evaluation[:feedback]
      )
    
      Rails.logger.info "PDF processing completed for submission #{submission_id}"
    rescue => e
      Rails.logger.error "PDF processing failed for submission #{submission_id}: #{e.message}"
      raise e
    end
  end

  private

  def extract_pdf_text(pdf_file)
    return '' unless pdf_file.attached?
  
    pdf_file.open do |file|
      reader = PDF::Reader.new(file)
      text = reader.pages.map(&:text).join(' ')
      text.gsub(/\s+/, ' ').strip
    end
  end

  def evaluate_with_ai(content, domain)
    # Call LLM pipeline service
    llm_service = LlmPipelineService.new
    llm_service.evaluate_submission(content, domain)
  end
end
```

### 5. Services

#### LLM Pipeline Service

```ruby
# app/services/llm_pipeline_service.rb
class LlmPipelineService
  include HTTParty
  
  base_uri ENV['LLM_PIPELINE_URL'] || 'http://localhost:8000'
  
  def initialize
    @timeout = 30
  end

  def evaluate_submission(content, domain)
    response = self.class.post('/api/v1/evaluate', {
      body: {
        domain: domain,
        prompt: 'Evaluate this student submission',
        rubric: default_rubric,
        submission: content
      }.to_json,
      headers: { 'Content-Type' => 'application/json' },
      timeout: @timeout
    })

    if response.success?
      parse_evaluation_response(response.parsed_response)
    else
      Rails.logger.error "LLM pipeline error: #{response.code} - #{response.message}"
      fallback_evaluation
    end
  rescue => e
    Rails.logger.error "LLM pipeline exception: #{e.message}"
    fallback_evaluation
  end

  def health_check
    response = self.class.get('/docs', timeout: 5)
    response.success?
  rescue
    false
  end

  private

  def default_rubric
    {
      rubric_id: 'default_rubric',
      criteria: [
        { criterion_id: 'content_quality', name: 'Content Quality', description: 'Overall quality of content' },
        { criterion_id: 'authenticity', name: 'Authenticity', description: 'Likelihood of human authorship' },
        { criterion_id: 'writing_style', name: 'Writing Style', description: 'Consistency and naturalness of writing' }
      ]
    }
  end

  def parse_evaluation_response(response)
    {
      classification: response.dig('classification', 'label')&.downcase || 'human',
      confidence: response.dig('confidence', 'confidence') || 0.5,
      rubric_scores: parse_rubric_scores(response.dig('rubric_scores')),
      feedback: response.dig('feedback', 'summary') || 'No feedback available'
    }
  end

  def parse_rubric_scores(rubric_scores)
    return default_rubric_scores unless rubric_scores.present?
  
    scores = {}
    rubric_scores['scores']&.each do |score|
      scores[score['criterion_id']] = score['rating']
    end
  
    # Ensure all required criteria are present
    default_rubric_scores.merge(scores)
  end

  def default_rubric_scores
    {
      'content_quality' => 'average',
      'authenticity' => 'average',
      'writing_style' => 'average'
    }
  end

  def fallback_evaluation
    {
      classification: 'human',
      confidence: 0.5,
      rubric_scores: default_rubric_scores,
      feedback: 'Evaluation temporarily unavailable'
    }
  end
end
```

### 6. Entities (API Serialization)

#### User Entity

```ruby
# app/entities/user_entity.rb
class UserEntity < Grape::Entity
  expose :id
  expose :email
  expose :name
  expose :role
  expose :institution
  expose :created_at
  expose :updated_at
end
```

#### Assignment Entity

```ruby
# app/entities/assignment_entity.rb
class AssignmentEntity < Grape::Entity
  expose :id
  expose :title
  expose :unit_code
  expose :description
  expose :due_at
  expose :status
  expose :prompt_text
  expose :submission_count
  expose :reviewed_submissions_count
  expose :created_at
  expose :updated_at
end
```

#### Submission Entity

```ruby
# app/entities/submission_entity.rb
class SubmissionEntity < Grape::Entity
  expose :id
  expose :student_id
  expose :student_name
  expose :content
  expose :status
  expose :submitted_at
  expose :pdf_filename
  expose :pdf_size
  expose :has_pdf
  expose :evaluation, using: EvaluationEntity
  expose :created_at
  expose :updated_at
end
```

### 7. Configuration

#### Application Configuration

```ruby
# config/application.rb
module AaieBackend
  class Application < Rails::Application
    config.load_defaults 7.0
    config.api_only = true
  
    # CORS configuration
    config.middleware.insert_before 0, Rack::Cors do
      allow do
        origins '*'
        resource '*', headers: :any, methods: [:get, :post, :put, :patch, :delete, :options, :head]
      end
    end
  
    # Active Storage configuration
    config.active_storage.variant_processor = :mini_magick
  
    # Time zone
    config.time_zone = 'UTC'
  
    # Locale
    config.i18n.default_locale = :en
  end
end
```

#### Environment Configuration

```ruby
# config/environments/development.rb
Rails.application.configure do
  config.cache_classes = false
  config.eager_load = false
  config.consider_all_requests_local = true
  config.server_timing = true
  
  # Active Storage
  config.active_storage.service = :local
  
  # Database
  config.active_record.dump_schema_after_migration = false
  
  # Logging
  config.log_level = :debug
  config.log_tags = [:request_id]
end

# config/environments/production.rb
Rails.application.configure do
  config.cache_classes = true
  config.eager_load = true
  config.consider_all_requests_local = false
  config.public_file_server.enabled = ENV['RAILS_SERVE_STATIC_FILES'].present?
  
  # Active Storage
  config.active_storage.service = :amazon
  
  # Database
  config.active_record.dump_schema_after_migration = false
  
  # Logging
  config.log_level = :info
  config.log_tags = [:request_id]
  config.log_formatter = ::Logger::Formatter.new
  
  # Caching
  config.cache_store = :redis_cache_store, { url: ENV['REDIS_URL'] }
end
```

### 8. Testing

#### Model Tests

```ruby
# spec/models/user_spec.rb
require 'rails_helper'

RSpec.describe User, type: :model do
  describe 'validations' do
    it { should validate_presence_of(:email) }
    it { should validate_presence_of(:name) }
    it { should validate_presence_of(:role) }
    it { should validate_uniqueness_of(:email) }
  end

  describe 'associations' do
    it { should have_many(:assignments).dependent(:destroy) }
    it { should have_many(:submissions).dependent(:destroy) }
    it { should have_many(:evaluations).dependent(:destroy) }
  end

  describe 'jwt_payload' do
    let(:user) { create(:user) }
  
    it 'includes user information' do
      payload = user.jwt_payload
      expect(payload[:sub]).to eq(user.id)
      expect(payload[:email]).to eq(user.email)
      expect(payload[:role]).to eq(user.role)
    end
  end
end
```

#### API Tests

```ruby
# spec/api/aaie/assignments_spec.rb
require 'rails_helper'

RSpec.describe Aaie::Assignments, type: :request do
  let(:user) { create(:user) }
  let(:token) { user.generate_jwt }
  let(:headers) { { 'Authorization' => "Bearer #{token}" } }

  describe 'GET /api/assignments' do
    let!(:assignments) { create_list(:assignment, 3, user: user) }

    it 'returns user assignments' do
      get '/api/assignments', headers: headers
    
      expect(response).to have_http_status(:ok)
      expect(JSON.parse(response.body)['assignments'].length).to eq(3)
    end
  end

  describe 'POST /api/assignments' do
    let(:assignment_params) do
      {
        title: 'Test Assignment',
        unit_code: 'TEST001',
        description: 'Test Description',
        due_at: 1.week.from_now
      }
    end

    it 'creates a new assignment' do
      expect {
        post '/api/assignments', params: assignment_params, headers: headers
      }.to change(Assignment, :count).by(1)
    
      expect(response).to have_http_status(:created)
    end
  end
end
```

### 9. Deployment Configuration

#### Docker Configuration

```dockerfile
# Dockerfile
FROM ruby:3.2-alpine

# Install dependencies
RUN apk add --no-cache \
    build-base \
    mysql-dev \
    imagemagick \
    tzdata

WORKDIR /app

# Copy Gemfile
COPY Gemfile Gemfile.lock ./
RUN bundle install --without development test

# Copy application
COPY . .

# Precompile assets
RUN bundle exec rails assets:precompile

# Expose port
EXPOSE 3000

# Start application
CMD ["bundle", "exec", "rails", "server", "-b", "0.0.0.0"]
```

#### Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  web:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_HOST=db
      - DATABASE_USERNAME=aaie
      - DATABASE_PASSWORD=password
      - REDIS_URL=redis://redis:6379/0
    depends_on:
      - db
      - redis
    volumes:
      - ./storage:/app/storage

  db:
    image: mariadb:10.9
    environment:
      - MYSQL_ROOT_PASSWORD=password
      - MYSQL_DATABASE=aaie_production
      - MYSQL_USER=aaie
      - MYSQL_PASSWORD=password
    volumes:
      - db_data:/var/lib/mysql
    ports:
      - "3306:3306"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  sidekiq:
    build: .
    command: bundle exec sidekiq
    environment:
      - DATABASE_HOST=db
      - DATABASE_USERNAME=aaie
      - DATABASE_PASSWORD=password
      - REDIS_URL=redis://redis:6379/0
    depends_on:
      - db
      - redis
    volumes:
      - ./storage:/app/storage

volumes:
  db_data:
```

### 10. Ontrack Integration Preparation

#### Ontrack Service

```ruby
# app/services/ontrack_service.rb
class OntrackService
  include HTTParty
  
  base_uri ENV['ONTRACK_API_URL']
  
  def initialize
    @api_key = ENV['ONTRACK_API_KEY']
    @headers = { 'Authorization' => "Bearer #{@api_key}" }
  end

  def sync_user(user)
    post('/users/sync', {
      body: {
        email: user.email,
        name: user.name,
        role: user.role,
        institution: user.institution
      }.to_json,
      headers: @headers.merge('Content-Type' => 'application/json')
    })
  end

  def sync_assignment(assignment)
    post('/assignments/sync', {
      body: {
        title: assignment.title,
        unit_code: assignment.unit_code,
        description: assignment.description,
        due_at: assignment.due_at,
        status: assignment.status
      }.to_json,
      headers: @headers.merge('Content-Type' => 'application/json')
    })
  end

  def get_ontrack_user(ontrack_id)
    get("/users/#{ontrack_id}", headers: @headers)
  end
end
```

#### Ontrack Integration Job

```ruby
# app/jobs/ontrack_sync_job.rb
class OntrackSyncJob < ApplicationJob
  queue_as :ontrack

  def perform(record_type, record_id)
    case record_type
    when 'User'
      user = User.find(record_id)
      OntrackService.new.sync_user(user)
    when 'Assignment'
      assignment = Assignment.find(record_id)
      OntrackService.new.sync_assignment(assignment)
    end
  end
end
```

## Migration Timeline

### Week 1-2: Foundation Setup

- [ ] Rails 7 API application setup
- [ ] Grape framework integration
- [ ] MariaDB configuration
- [ ] Basic authentication setup

### Week 3-4: Database and Models

- [ ] Database migrations
- [ ] Model definitions and associations
- [ ] Model validations and scopes
- [ ] Database seeding

### Week 5-8: API Development

- [ ] Authentication API
- [ ] Assignment management API
- [ ] PDF submission API
- [ ] Evaluation API
- [ ] Reporting API

### Week 9-10: Background Jobs and Services

- [ ] PDF processing jobs
- [ ] LLM pipeline integration
- [ ] Email notifications
- [ ] File upload handling

### Week 11-12: Testing and Deployment

- [ ] Unit and integration tests
- [ ] API documentation
- [ ] Production deployment
- [ ] Performance optimization

## Risk Mitigation

### 1. Technical Risks

- **Rails Learning Curve**: Provide training and documentation
- **Performance Issues**: Implement caching and optimization
- **Database Migration**: Use incremental migration approach

### 2. Business Risks

- **Feature Parity**: Maintain comprehensive testing
- **API Compatibility**: Ensure API compatibility
- **Timeline Delays**: Implement agile development practices

### 3. Mitigation Strategies

- **Parallel Development**: Run both systems during transition
- **API Versioning**: Use API versioning for gradual migration
- **Rollback Plan**: Maintain ability to revert to Node.js version
- **Team Training**: Provide comprehensive Rails training

## Success Metrics

### 1. Technical Metrics

- **Performance**: API response times < 200ms
- **Reliability**: 99.9% uptime
- **Test Coverage**: > 90% code coverage
- **Security**: Pass security audits

### 2. Business Metrics

- **Feature Parity**: 100% feature compatibility
- **API Compatibility**: 100% API compatibility
- **Development Velocity**: Improved development speed
- **Maintenance Cost**: Reduced maintenance overhead

## Conclusion

This migration guide provides a comprehensive roadmap for transitioning the AAIE backend from Node.js/Express to Ruby on Rails with Grape Framework. The migration will result in a more maintainable, scalable, and enterprise-ready application that aligns with Ontrack integration requirements.

The Rails ecosystem provides excellent tools for rapid development, testing, and deployment, while Grape ensures a clean, API-first architecture. The focus on convention over configuration, comprehensive testing, and enterprise patterns will position the application for long-term success and seamless integration with the Ontrack platform.

---

**Ruby on Rails Migration Guide** - Preparing AAIE for enterprise-grade development and Ontrack integration.
