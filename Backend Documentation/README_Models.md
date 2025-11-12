# Models Directory

## Overview

The `models` directory contains database models and schemas for the AAIE backend application. These models define the structure and validation rules for data stored in MongoDB using Mongoose ODM. The models are designed to work with the current MongoDB-based system and will be updated during the migration to MariaDB.

## Table of Contents

- [Directory Structure](#directory-structure)
- [Assignment Model](#assignment-model)
- [User Model](#user-model)
- [Submission Model](#submission-model)
- [Evaluation Model](#evaluation-model)
- [Model Architecture](#model-architecture)
- [Validation](#validation)
- [Indexes](#indexes)
- [Relationships](#relationships)
- [Testing](#testing)

## Directory Structure

```
models/
├── Assignment.ts              # Assignment data model
└── (Additional models defined in server.ts)
```

## Assignment Model

### Purpose

Defines the structure and validation rules for assignment data in the database.

### Schema Definition

```typescript
import mongoose, { Schema, Document } from 'mongoose';

export interface IAssignment extends Document {
  title: string;
  unit_code: string;
  description?: string;
  due_at: Date;
  status: 'active' | 'closed';
  owner_id: mongoose.Types.ObjectId;
  prompt_text?: string;
  created_at: Date;
  updated_at: Date;
}

const AssignmentSchema = new Schema<IAssignment>({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  unit_code: {
    type: String,
    required: [true, 'Unit code is required'],
    trim: true,
    uppercase: true,
    maxlength: [20, 'Unit code cannot exceed 20 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  due_at: {
    type: Date,
    required: [true, 'Due date is required'],
    validate: {
      validator: function(value: Date) {
        return value > new Date();
      },
      message: 'Due date must be in the future'
    }
  },
  status: {
    type: String,
    enum: ['active', 'closed'],
    default: 'active'
  },
  owner_id: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Owner ID is required']
  },
  prompt_text: {
    type: String,
    trim: true,
    maxlength: [5000, 'Prompt text cannot exceed 5000 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
```

### Key Features

- **Required Fields**: Title, unit code, due date, owner ID
- **Validation**: Custom validators for data integrity
- **Enums**: Status field with predefined values
- **References**: Owner ID references User model
- **Timestamps**: Automatic created_at and updated_at fields
- **Virtuals**: Computed properties for JSON serialization

### Usage Example

```typescript
import { Assignment } from '../models/Assignment';

// Create new assignment
const assignment = new Assignment({
  title: 'Research Paper',
  unit_code: 'ENG101',
  description: 'Write a research paper on climate change',
  due_at: new Date('2024-12-31'),
  owner_id: 'user123',
  status: 'active'
});

await assignment.save();

// Find assignments
const assignments = await Assignment.find({ status: 'active' });

// Update assignment
await Assignment.findByIdAndUpdate(assignmentId, {
  status: 'closed'
});
```

## User Model

### Purpose

Defines the structure and validation rules for user data in the database.

### Schema Definition

```typescript
export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  role: 'educator' | 'admin';
  institution?: string;
  created_at: Date;
  updated_at: Date;
}

const UserSchema = new Schema<IUser>({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters long']
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  role: {
    type: String,
    enum: ['educator', 'admin'],
    default: 'educator'
  },
  institution: {
    type: String,
    trim: true,
    maxlength: [200, 'Institution name cannot exceed 200 characters']
  }
}, {
  timestamps: true,
  toJSON: { 
    transform: function(doc, ret) {
      delete ret.password;
      return ret;
    }
  }
});
```

### Key Features

- **Email Validation**: Unique email with format validation
- **Password Security**: Minimum length requirement
- **Role Management**: Educator and admin roles
- **Data Sanitization**: Automatic password removal from JSON
- **Institution Support**: Optional institution field

## Submission Model

### Purpose

Defines the structure and validation rules for submission data in the database.

### Schema Definition

```typescript
export interface ISubmission extends Document {
  assignment_id: mongoose.Types.ObjectId;
  student_id: string;
  student_name?: string;
  content?: string;
  file_url?: string;
  status: 'draft' | 'submitted' | 'reviewed' | 'needs_followup' | 'archived';
  chat_log?: string;
  prompt_text?: string;
  submitted_at?: Date;
  created_at: Date;
  updated_at: Date;
}

const SubmissionSchema = new Schema<ISubmission>({
  assignment_id: {
    type: Schema.Types.ObjectId,
    ref: 'Assignment',
    required: [true, 'Assignment ID is required']
  },
  student_id: {
    type: String,
    required: [true, 'Student ID is required'],
    trim: true,
    uppercase: true,
    maxlength: [50, 'Student ID cannot exceed 50 characters']
  },
  student_name: {
    type: String,
    trim: true,
    maxlength: [100, 'Student name cannot exceed 100 characters']
  },
  content: {
    type: String,
    trim: true,
    maxlength: [50000, 'Content cannot exceed 50000 characters']
  },
  file_url: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['draft', 'submitted', 'reviewed', 'needs_followup', 'archived'],
    default: 'draft'
  },
  chat_log: {
    type: String,
    trim: true,
    maxlength: [10000, 'Chat log cannot exceed 10000 characters']
  },
  prompt_text: {
    type: String,
    trim: true,
    maxlength: [5000, 'Prompt text cannot exceed 5000 characters']
  },
  submitted_at: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
```

### Key Features

- **Assignment Reference**: Links to Assignment model
- **Student Information**: Student ID and optional name
- **Content Support**: Text content and file URL
- **Status Workflow**: Complete status lifecycle
- **Submission Tracking**: Submitted timestamp

## Evaluation Model

### Purpose

Defines the structure and validation rules for evaluation data in the database with standardized rubric dimensions.

### Schema Definition

```typescript
export interface IEvaluation extends Document {
  submission_id: mongoose.Types.ObjectId;
  classification: 'Human' | 'AI' | 'Hybrid';
  confidence: number;
  rubric_scores: {
    content_quality: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
    authenticity: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
    writing_style: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
  };
  llm_feedback: string;
  teacher_notes?: string;
  evaluated_by?: mongoose.Types.ObjectId;
  evaluation_history: Array<{
    timestamp: Date;
    changes: any;
    changed_by: mongoose.Types.ObjectId;
  }>;
  created_at: Date;
  updated_at: Date;
}

const EvaluationSchema = new Schema<IEvaluation>({
  submission_id: {
    type: Schema.Types.ObjectId,
    ref: 'Submission',
    required: [true, 'Submission ID is required'],
    unique: true
  },
  classification: {
    type: String,
    enum: ['Human', 'AI', 'Hybrid'],
    required: [true, 'Classification is required']
  },
  confidence: {
    type: Number,
    required: [true, 'Confidence is required'],
    min: [0, 'Confidence must be between 0 and 1'],
    max: [1, 'Confidence must be between 0 and 1']
  },
  rubric_scores: {
    content_quality: {
      type: String,
      enum: ['excellent', 'good', 'average', 'needs_improvement', 'poor'],
      required: [true, 'Content quality score is required']
    },
    authenticity: {
      type: String,
      enum: ['excellent', 'good', 'average', 'needs_improvement', 'poor'],
      required: [true, 'Authenticity score is required']
    },
    writing_style: {
      type: String,
      enum: ['excellent', 'good', 'average', 'needs_improvement', 'poor'],
      required: [true, 'Writing style score is required']
    }
  },
  llm_feedback: {
    type: String,
    required: [true, 'LLM feedback is required'],
    trim: true,
    maxlength: [10000, 'LLM feedback cannot exceed 10000 characters']
  },
  teacher_notes: {
    type: String,
    trim: true,
    maxlength: [5000, 'Teacher notes cannot exceed 5000 characters']
  },
  evaluated_by: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  evaluation_history: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    changes: {
      type: Schema.Types.Mixed
    },
    changed_by: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
```

### Key Features

- **Submission Reference**: Links to Submission model
- **AI Classification**: Human/AI/Hybrid classification with confidence scores
- **Standardized Rubric Dimensions**: **ACTIVE** - Consistent rubric criteria:
  - **Content Quality**: Overall quality of content
  - **Authenticity**: Likelihood of human authorship
  - **Writing Style**: Consistency and naturalness of writing
- **Label-based Scoring**: Excellent, Good, Average, Needs Improvement, Poor
- **Evaluation History**: Track changes over time
- **Teacher Notes**: Additional educator feedback

### Rubric Score Structure _ **NEW**

```typescript
// Standardized rubric score structure
interface RubricScores {
  content_quality: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
  authenticity: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
  writing_style: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
}

// Usage example
const evaluation = new Evaluation({
  submission_id: submissionId,
  classification: 'Human',
  confidence: 0.95,
  rubric_scores: {
    content_quality: 'good',
    authenticity: 'excellent',
    writing_style: 'average'
  },
  llm_feedback: 'The submission demonstrates good content quality...'
});
```

## Model Architecture

### Design Principles

- **Schema Validation**: Comprehensive field validation
- **Type Safety**: TypeScript interfaces for type safety
- **Relationships**: Proper model relationships and references
- **Indexing**: Strategic database indexing for performance
- **Virtuals**: Computed properties for enhanced functionality
- **Standardized Rubric**: **NEW** - Consistent rubric dimensions across all evaluations

### Model Relationships

```typescript
// Model relationship diagram
User (1) -> (N) Assignment
User (1) -> (N) Evaluation
Assignment (1) -> (N) Submission
Submission (1) -> (1) Evaluation
```

### Schema Options

```typescript
// Common schema options
{
  timestamps: true,           // Automatic created_at/updated_at
  toJSON: { virtuals: true }, // Include virtuals in JSON
  toObject: { virtuals: true }, // Include virtuals in objects
  versionKey: false,          // Disable __v field
  strict: true               // Strict mode for validation
}
```

## Validation

### Built-in Validators

- **Required**: Field is mandatory
- **Type**: Data type validation
- **Enum**: Predefined value validation
- **Min/Max**: Length and value range validation
- **Match**: Regular expression validation
- **Unique**: Uniqueness constraint

### Custom Validators 

```typescript
// Custom validator for rubric scores
rubric_scores: {
  type: {
    content_quality: {
      type: String,
      enum: ['excellent', 'good', 'average', 'needs_improvement', 'poor'],
      required: true
    },
    authenticity: {
      type: String,
      enum: ['excellent', 'good', 'average', 'needs_improvement', 'poor'],
      required: true
    },
    writing_style: {
      type: String,
      enum: ['excellent', 'good', 'average', 'needs_improvement', 'poor'],
      required: true
    }
  },
  validate: {
    validator: function(scores: RubricScores) {
      // Ensure all required rubric dimensions are present
      return scores.content_quality && scores.authenticity && scores.writing_style;
    },
    message: 'All rubric dimensions must be provided'
  }
}
```

### Validation Error Handling

```typescript
// Validation error handling
try {
  const evaluation = new Evaluation(data);
  await evaluation.save();
} catch (error) {
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((err: any) => err.message);
    throw new ValidationError(errors.join(', '));
  }
  throw error;
}
```

## Indexes

### Performance Indexes 

```typescript
// Create indexes for performance
AssignmentSchema.index({ owner_id: 1, status: 1 });
AssignmentSchema.index({ due_at: 1 });
SubmissionSchema.index({ assignment_id: 1, status: 1 });
SubmissionSchema.index({ student_id: 1 });
EvaluationSchema.index({ submission_id: 1 });
EvaluationSchema.index({ classification: 1 }); // NEW - For AI classification queries
EvaluationSchema.index({ 'rubric_scores.content_quality': 1 }); // NEW - For rubric score queries
UserSchema.index({ email: 1 }, { unique: true });
```

### Compound Indexes

```typescript
// Compound indexes for complex queries
AssignmentSchema.index({ 
  owner_id: 1, 
  status: 1, 
  due_at: 1 
});

// NEW - Compound index for evaluation queries
EvaluationSchema.index({ 
  classification: 1, 
  confidence: 1 
});

// NEW - Compound index for rubric score analysis
EvaluationSchema.index({ 
  'rubric_scores.content_quality': 1,
  'rubric_scores.authenticity': 1,
  'rubric_scores.writing_style': 1
});
```

## Relationships

### Population

```typescript
// Populate related documents
const assignment = await Assignment.findById(id)
  .populate('owner_id', 'name email')
  .exec();

const submission = await Submission.findById(id)
  .populate('assignment_id', 'title unit_code')
  .populate('evaluation')
  .exec();

// NEW - Populate evaluation with rubric scores
const evaluation = await Evaluation.findById(id)
  .populate('submission_id', 'content student_id')
  .populate('evaluated_by', 'name email')
  .exec();
```

### Virtual Relationships

```typescript
// Virtual for submission count
AssignmentSchema.virtual('submissionCount', {
  ref: 'Submission',
  localField: '_id',
  foreignField: 'assignment_id',
  count: true
});

// NEW - Virtual for evaluation statistics
EvaluationSchema.virtual('overallScore', {
  get: function() {
    const scores = this.rubric_scores;
    const scoreValues = {
      'excellent': 5,
      'good': 4,
      'average': 3,
      'needs_improvement': 2,
      'poor': 1
    };
  
    const total = scoreValues[scores.content_quality] + 
                  scoreValues[scores.authenticity] + 
                  scoreValues[scores.writing_style];
  
    const average = total / 3;
  
    if (average >= 4.5) return 'excellent';
    if (average >= 3.5) return 'good';
    if (average >= 2.5) return 'average';
    if (average >= 1.5) return 'needs_improvement';
    return 'poor';
  }
});
```

## Testing

### Model Testing

```typescript
import { Evaluation } from '../models/Evaluation';

describe('Evaluation Model', () => {
  it('should create evaluation with standardized rubric scores', async () => {
    const evaluationData = {
      submission_id: new mongoose.Types.ObjectId(),
      classification: 'Human',
      confidence: 0.95,
      rubric_scores: {
        content_quality: 'good',
        authenticity: 'excellent',
        writing_style: 'average'
      },
      llm_feedback: 'The submission demonstrates good content quality...'
    };

    const evaluation = new Evaluation(evaluationData);
    const savedEvaluation = await evaluation.save();

    expect(savedEvaluation.classification).toBe('Human');
    expect(savedEvaluation.rubric_scores.content_quality).toBe('good');
    expect(savedEvaluation.rubric_scores.authenticity).toBe('excellent');
    expect(savedEvaluation.rubric_scores.writing_style).toBe('average');
  });

  it('should fail validation with missing rubric dimensions', async () => {
    const evaluationData = {
      submission_id: new mongoose.Types.ObjectId(),
      classification: 'Human',
      confidence: 0.95,
      rubric_scores: {
        content_quality: 'good',
        // Missing authenticity and writing_style
      },
      llm_feedback: 'Test feedback'
    };

    const evaluation = new Evaluation(evaluationData);
  
    await expect(evaluation.save()).rejects.toThrow('ValidationError');
  });
});
```

### Integration Testing

```typescript
describe('Model Relationships with Rubric Scores', () => {
  it('should populate evaluation with rubric scores', async () => {
    const submission = await Submission.create({
      assignment_id: new mongoose.Types.ObjectId(),
      student_id: 'S001',
      content: 'Test submission content'
    });

    const evaluation = await Evaluation.create({
      submission_id: submission._id,
      classification: 'Human',
      confidence: 0.95,
      rubric_scores: {
        content_quality: 'good',
        authenticity: 'excellent',
        writing_style: 'average'
      },
      llm_feedback: 'Test feedback'
    });

    const populatedEvaluation = await Evaluation.findById(evaluation._id)
      .populate('submission_id', 'content student_id')
      .exec();

    expect(populatedEvaluation.submission_id.content).toBe('Test submission content');
    expect(populatedEvaluation.rubric_scores.content_quality).toBe('good');
  });
});
```

## Migration Considerations

### Current State (MongoDB)

- All models work with MongoDB and Mongoose ODM
- Standardized rubric dimensions are enforced at the schema level
- AI classification and confidence scores are properly validated
- Model relationships are maintained through ObjectId references

### Future State (MariaDB)

- Models will be converted to ActiveRecord models
- Rubric scores will be stored as JSON columns
- Model relationships will use foreign key constraints
- Validation will be handled at the application level

### Migration Strategy

- **Schema Conversion**: Convert Mongoose schemas to ActiveRecord models
- **Data Migration**: Migrate existing data with rubric score normalization
- **Validation**: Update validation logic for ActiveRecord
- **Testing**: Comprehensive testing before and after migration

---

**Models Directory** - Database models and schemas for the AAIE backend system with standardized rubric dimensions and AI evaluation support.
