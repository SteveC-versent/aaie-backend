import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import dotenv from 'dotenv';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Load environment variables
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req: any, file: any, cb: any) => {
  // Allow only image files
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Serve uploaded files statically
app.use('/uploads', express.static(uploadsDir));

// Simple in-memory token storage
const tokens = new Map<string, { userId: string; role: string; email: string }>();

// Type definitions
interface UserDocument extends Document {
  email: string;
  password: string;
  name: string;
  role: 'educator' | 'admin';
  institution?: string;
  profile_picture?: string;
  profile_image?: string;
  isActive: boolean;
  lastLogin?: Date;
  created_at: Date;
  updated_at: Date;
}

interface AssignmentDocument extends Document {
  title: string;
  unit_code: string;
  description?: string;
  due_at: Date;
  owner_id: mongoose.Types.ObjectId;
  prompt_text?: string;
  rubric_criteria?: any;
  isPublished: boolean;
  maxSubmissions: number;
  created_at: Date;
  updated_at: Date;
}

interface SubmissionDocument extends Document {
  assignment_id: mongoose.Types.ObjectId;
  student_id: string;
  student_name?: string;
  content?: string;
  file_url?: string;
  status: 'draft' | 'submitted' | 'reviewed' | 'needs_followup' | 'archived';
  chat_log?: string;
  prompt_text?: string;
  submitted_at?: Date;
  reviewed_at?: Date;
  reviewed_by?: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
}

interface EvaluationDocument extends Document {
  submission_id: mongoose.Types.ObjectId;
  classification: 'Human' | 'AI' | 'Hybrid';
  confidence: number;
  rubric_scores: any;
  llm_feedback?: string;
  teacher_notes?: string;
  evaluation_history: Array<{
    timestamp: Date;
    classification: string;
    confidence: number;
    rubric_scores: any;
    llm_feedback?: string;
    teacher_notes?: string;
  }>;
  published_at?: Date;
  evaluated_by?: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
}

interface FileDocument extends Document {
  filename: string;
  original_name: string;
  mime_type: string;
  size: number;
  uploaded_by: mongoose.Types.ObjectId;
  assignment_id?: mongoose.Types.ObjectId;
  submission_id?: mongoose.Types.ObjectId;
  file_path: string;
  isPublic: boolean;
  download_count: number;
  created_at: Date;
  updated_at: Date;
}

interface AuthenticatedRequest extends Request {
  user?: { userId: string; role: string; email: string };
}

// Connect to MongoDB
async function connectDb(): Promise<void> {
  try {
    const useInMemory = process.env.USE_IN_MEMORY_DB === 'true';
    
    if (useInMemory) {
      // Use in-memory database for development/testing
      const memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri();
      await mongoose.connect(memUri);
      console.log('Connected to in-memory MongoDB');
    } else {
      // Use real MongoDB database
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/aaie';
      await mongoose.connect(mongoUri);
      console.log(`Connected to MongoDB at ${mongoUri}`);
    }
  } catch (err) {
    console.error('DB connection failed:', (err as Error).message);
    process.exit(1);
  }
}

// Models
const UserSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  name: { type: String, required: true, trim: true },
  role: { type: String, enum: ['educator', 'admin'], default: 'educator' },
  institution: { type: String, trim: true },
  profile_picture: { type: String },
  profile_image: { type: String },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const AssignmentSchema = new Schema({
  title: { type: String, required: true, trim: true },
  unit_code: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  due_at: { type: Date, required: true },
  owner_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  prompt_text: { type: String, trim: true },
  rubric_criteria: { type: Object },
  isPublished: { type: Boolean, default: false },
  maxSubmissions: { type: Number, default: 1 },
  status: { type: String, enum: ['active', 'closed'], default: 'active' },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const SubmissionSchema = new Schema({
  assignment_id: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true },
  student_id: { type: String, required: true, trim: true },
  student_name: { type: String, trim: true },
  content: { type: String },
  file_url: { type: String },
  status: { type: String, enum: ['draft', 'submitted', 'reviewed', 'needs_followup', 'archived'], default: 'draft' },
  chat_log: { type: String },
  prompt_text: { type: String },
  submitted_at: { type: Date },
  reviewed_at: { type: Date },
  reviewed_by: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const EvaluationSchema = new Schema({
  submission_id: { type: Schema.Types.ObjectId, ref: 'Submission', required: true, unique: true },
  classification: { type: String, enum: ['Human', 'AI', 'Hybrid'], required: true },
  confidence: { type: Number, required: true, min: 0, max: 1 },
  rubric_scores: { type: Object, default: {} },
  llm_feedback: { type: String },
  teacher_notes: { type: String },
  evaluation_history: [{ 
    timestamp: { type: Date, default: Date.now },
    classification: String,
    confidence: Number,
    rubric_scores: Object,
    llm_feedback: String,
    teacher_notes: String
  }],
  published_at: { type: Date },
  evaluated_by: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const FileSchema = new Schema({
  filename: { type: String, required: true },
  original_name: { type: String, required: true },
  mime_type: { type: String, required: true },
  size: { type: Number, required: true },
  uploaded_by: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  assignment_id: { type: Schema.Types.ObjectId, ref: 'Assignment' },
  submission_id: { type: Schema.Types.ObjectId, ref: 'Submission' },
  file_path: { type: String, required: true },
  isPublic: { type: Boolean, default: false },
  download_count: { type: Number, default: 0 },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const User = mongoose.model<UserDocument>('User', UserSchema);
const Assignment = mongoose.model<AssignmentDocument>('Assignment', AssignmentSchema);
const Submission = mongoose.model<SubmissionDocument>('Submission', SubmissionSchema);
const Evaluation = mongoose.model<EvaluationDocument>('Evaluation', EvaluationSchema);
const File = mongoose.model<FileDocument>('File', FileSchema);

// Models will be initialized after routes are imported

// Mock AI Service
class MockAIService {
  async classifySubmission(content: string): Promise<{ classification: string; confidence: number }> {
    await new Promise(resolve => setTimeout(resolve, 100));
    const wordCount = content.split(/\s+/).length;
    const hasPersonalPronouns = /\b(I|me|my|we|our)\b/i.test(content);
    
    let classification: string, confidence: number;
    if (hasPersonalPronouns && wordCount > 50) {
      classification = 'Human';
      confidence = 0.85 + Math.random() * 0.1;
    } else if (wordCount < 30) {
      classification = 'AI';
      confidence = 0.75 + Math.random() * 0.15;
    } else {
      classification = 'Hybrid';
      confidence = 0.65 + Math.random() * 0.2;
    }
    
    return { classification, confidence };
  }

  async scoreRubric(content: string): Promise<{ conceptual: number; application: number; evaluation: number; writing: number }> {
    await new Promise(resolve => setTimeout(resolve, 100));
    const wordCount = content.split(/\s+/).length;
    const hasCitations = /\b(according to|research shows|studies indicate)\b/i.test(content);
    const hasExamples = /\b(for example|such as|including)\b/i.test(content);
    const hasAnalysis = /\b(therefore|however|consequently)\b/i.test(content);
    
    return {
      conceptual: this.calculateScore(wordCount, hasCitations),
      application: this.calculateScore(wordCount, hasExamples),
      evaluation: this.calculateScore(wordCount, hasAnalysis),
      writing: this.calculateScore(wordCount, content.includes('.') && content.includes(','))
    };
  }

  async generateFeedback(content: string, classification: { classification: string; confidence: number }, rubric_scores: any): Promise<string> {
    await new Promise(resolve => setTimeout(resolve, 100));
    const avgScore = Object.values(rubric_scores).reduce((a: number, b: any) => a + (typeof b === 'number' ? b : 0), 0) / 4;
    
    let feedback = '';
    if (avgScore >= 3.5) {
      feedback = 'Excellent work! This submission demonstrates strong understanding and clear communication. ';
    } else if (avgScore >= 2.5) {
      feedback = 'Good work with room for improvement. Consider adding more specific examples and analysis. ';
    } else {
      feedback = 'This submission needs significant improvement. Focus on developing clearer arguments and providing evidence. ';
    }
    
    if (classification.classification === 'AI') {
      feedback += 'Note: This appears to be AI-generated content. Consider developing more original insights.';
    } else if (classification.classification === 'Hybrid') {
      feedback += 'This shows a mix of human and AI-generated content. Focus on developing your unique voice.';
    } else {
      feedback += 'This demonstrates authentic human thinking and analysis.';
    }
    
    return feedback;
  }

  async evaluateSubmission(content: string): Promise<{
    classification: { classification: string; confidence: number };
    rubric_scores: { conceptual: number; application: number; evaluation: number; writing: number };
    ai_feedback: string;
  }> {
    const classification = await this.classifySubmission(content);
    const rubric_scores = await this.scoreRubric(content);
    const feedback = await this.generateFeedback(content, classification, rubric_scores);
    
    return {
      classification,
      rubric_scores,
      ai_feedback: feedback
    };
  }

  private calculateScore(wordCount: number, hasFeature: boolean): number {
    let score = 2;
    if (wordCount > 100) score += 1;
    if (hasFeature) score += 1;
    if (wordCount > 200) score += 1;
    return Math.min(4, Math.max(1, score));
  }
}

const aiService = new MockAIService();

// Middleware
const authMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }
  
  const userData = tokens.get(token);
  if (!userData) {
    res.status(401).json({ error: 'Invalid token' });
    return;
  }
  
  req.user = userData;
  next();
};

const adminMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  next();
};

// Health check
app.get('/health', (req: Request, res: Response) => {
  const dbType = process.env.USE_IN_MEMORY_DB === 'true' ? 'in-memory' : 'persistent';
  res.json({
    ok: true,
    timestamp: new Date().toISOString(),
    environment: dbType,
    llmService: 'mock/dummy'
  });
});

// Interactive API Documentation
app.get('/', (req: Request, res: Response) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>AAIE Backend API - Interactive Testing</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
            .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            h1 { color: #333; text-align: center; }
            h2 { color: #666; border-bottom: 2px solid #eee; padding-bottom: 10px; }
            h3 { color: #888; margin-top: 30px; }
            .api-section { margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
            .api-form { background: #f9f9f9; padding: 15px; border-radius: 5px; margin: 10px 0; }
            .form-group { margin: 10px 0; }
            label { display: block; margin-bottom: 5px; font-weight: bold; }
            input, textarea, select { width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box; }
            button { background: #007bff; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; margin: 5px; }
            button:hover { background: #0056b3; }
            .response { background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px; padding: 10px; margin: 10px 0; white-space: pre-wrap; font-family: monospace; }
            .token-display { background: #e9ecef; padding: 10px; border-radius: 4px; margin: 10px 0; word-break: break-all; }
            .mock-notice { background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 10px; border-radius: 4px; margin: 10px 0; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>AAIE Backend API - Interactive Testing</h1>
            
            <div class="mock-notice">
                <strong>Note:</strong> LLM APIs are dummy/mock implementations. All other APIs are production-ready.
            </div>

            <div class="api-section">
                <h2>Authentication APIs</h2>
                
                <div class="api-form">
                    <h3>Register User</h3>
                    <div class="form-group">
                        <label>Email:</label>
                        <input type="email" id="registerEmail" value="educator@test.com">
                    </div>
                    <div class="form-group">
                        <label>Password:</label>
                        <input type="password" id="registerPassword" value="password123">
                    </div>
                    <div class="form-group">
                        <label>Name:</label>
                        <input type="text" id="registerName" value="Test Educator">
                    </div>
                    <div class="form-group">
                        <label>Role:</label>
                        <select id="registerRole">
                            <option value="educator">Educator</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Institution:</label>
                        <input type="text" id="registerInstitution" value="Test University">
                    </div>
                    <button onclick="registerUser()">Register</button>
                    <div id="registerResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Login</h3>
                    <div class="form-group">
                        <label>Email:</label>
                        <input type="email" id="loginEmail" value="educator@test.com">
                    </div>
                    <div class="form-group">
                        <label>Password:</label>
                        <input type="password" id="loginPassword" value="password123">
                    </div>
                    <button onclick="loginUser()">Login</button>
                    <div id="loginResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Get Current User</h3>
                    <button onclick="getCurrentUser()">Get User Info</button>
                    <div id="userResponse" class="response" style="display:none;"></div>
                </div>

                <div id="tokenDisplay" class="token-display" style="display:none;">
                    <strong>Current Token:</strong> <span id="currentToken"></span>
                </div>
            </div>

            <div class="api-section">
                <h2>LLM APIs (Mock/Dummy)</h2>
                
                <div class="api-form">
                    <h3>Classify Submission</h3>
                    <div class="form-group">
                        <label>Student Submission:</label>
                        <textarea id="classifySubmission" rows="4">This is my personal analysis. I believe that we need to consider multiple perspectives when examining this issue.</textarea>
                    </div>
                    <button onclick="classifySubmission()">Classify</button>
                    <div id="classifyResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Rubric Scoring</h3>
                    <div class="form-group">
                        <label>Student Submission:</label>
                        <textarea id="rubricSubmission" rows="4">This is my personal analysis. I believe that we need to consider multiple perspectives when examining this issue.</textarea>
                    </div>
                    <button onclick="scoreRubric()">Score Rubric</button>
                    <div id="rubricResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Generate Feedback</h3>
                    <div class="form-group">
                        <label>Student Submission:</label>
                        <textarea id="feedbackSubmission" rows="4">This is my personal analysis. I believe that we need to consider multiple perspectives when examining this issue.</textarea>
                    </div>
                    <button onclick="generateFeedback()">Generate Feedback</button>
                    <div id="feedbackResponse" class="response" style="display:none;"></div>
                </div>
            </div>

            <div class="api-section">
                <h2>Assignment APIs</h2>
                
                <div class="api-form">
                    <h3>Create Assignment</h3>
                    <div class="form-group">
                        <label>Title:</label>
                        <input type="text" id="assignmentTitle" value="Test Assignment">
                    </div>
                    <div class="form-group">
                        <label>Unit Code:</label>
                        <input type="text" id="assignmentUnitCode" value="CS101">
                    </div>
                    <div class="form-group">
                        <label>Description:</label>
                        <textarea id="assignmentDescription" rows="3">Test assignment description</textarea>
                    </div>
                    <div class="form-group">
                        <label>Due Date:</label>
                        <input type="datetime-local" id="assignmentDueDate" value="2024-12-31T23:59">
                    </div>
                    <button onclick="createAssignment()">Create Assignment</button>
                    <div id="createAssignmentResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>List Assignments</h3>
                    <button onclick="listAssignments()">Get Assignments</button>
                    <div id="listAssignmentsResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Submit to Assignment</h3>
                    <div class="form-group">
                        <label>Assignment ID:</label>
                        <input type="text" id="submitAssignmentId" placeholder="Enter assignment ID">
                    </div>
                    <div class="form-group">
                        <label>Student ID:</label>
                        <input type="text" id="submitStudentId" value="student1">
                    </div>
                    <div class="form-group">
                        <label>Student Name:</label>
                        <input type="text" id="submitStudentName" value="John Doe">
                    </div>
                    <div class="form-group">
                        <label>Content:</label>
                        <textarea id="submitContent" rows="6">This is my personal analysis of AI. I believe that artificial intelligence has both benefits and challenges.</textarea>
                    </div>
                    <button onclick="submitToAssignment()">Submit</button>
                    <div id="submitResponse" class="response" style="display:none;"></div>
                </div>
            </div>

            <div class="api-section">
                <h2>Submission APIs</h2>
                
                <div class="api-form">
                    <h3>Get Submission Details</h3>
                    <div class="form-group">
                        <label>Submission ID:</label>
                        <input type="text" id="getSubmissionId" placeholder="Enter submission ID">
                    </div>
                    <button onclick="getSubmission()">Get Submission</button>
                    <div id="getSubmissionResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Update Submission Status</h3>
                    <div class="form-group">
                        <label>Submission ID:</label>
                        <input type="text" id="updateStatusId" placeholder="Enter submission ID">
                    </div>
                    <div class="form-group">
                        <label>Status:</label>
                        <select id="updateStatus">
                            <option value="draft">Draft</option>
                            <option value="submitted">Submitted</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="needs_followup">Needs Follow-up</option>
                            <option value="archived">Archived</option>
                        </select>
                    </div>
                    <button onclick="updateSubmissionStatus()">Update Status</button>
                    <div id="updateStatusResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Update Assignment</h3>
                    <div class="form-group">
                        <label>Assignment ID:</label>
                        <input type="text" id="updateAssignmentId" placeholder="Enter assignment ID">
                    </div>
                    <div class="form-group">
                        <label>Title:</label>
                        <input type="text" id="updateAssignmentTitle">
                    </div>
                    <div class="form-group">
                        <label>Unit Code:</label>
                        <input type="text" id="updateAssignmentUnitCode">
                    </div>
                    <div class="form-group">
                        <label>Description:</label>
                        <textarea id="updateAssignmentDescription" rows="3"></textarea>
                    </div>
                    <div class="form-group">
                        <label>Due Date:</label>
                        <input type="datetime-local" id="updateAssignmentDueDate">
                    </div>
                    <button onclick="updateAssignment()">Update Assignment</button>
                    <div id="updateAssignmentResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Delete Assignment</h3>
                    <div class="form-group">
                        <label>Assignment ID:</label>
                        <input type="text" id="deleteAssignmentId" placeholder="Enter assignment ID">
                    </div>
                    <button onclick="deleteAssignment()">Delete Assignment</button>
                    <div id="deleteAssignmentResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Update Submission</h3>
                    <div class="form-group">
                        <label>Submission ID:</label>
                        <input type="text" id="updateSubmissionId" placeholder="Enter submission ID">
                    </div>
                    <div class="form-group">
                        <label>Student ID:</label>
                        <input type="text" id="updateSubmissionStudentId">
                    </div>
                    <div class="form-group">
                        <label>Student Name:</label>
                        <input type="text" id="updateSubmissionStudentName">
                    </div>
                    <div class="form-group">
                        <label>Content:</label>
                        <textarea id="updateSubmissionContent" rows="6"></textarea>
                    </div>
                    <div class="form-group">
                        <label>Status:</label>
                        <select id="updateSubmissionStatus">
                            <option value="draft">Draft</option>
                            <option value="submitted">Submitted</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="needs_followup">Needs Follow-up</option>
                            <option value="archived">Archived</option>
                        </select>
                    </div>
                    <button onclick="updateSubmission()">Update Submission</button>
                    <div id="updateSubmissionResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Delete Submission</h3>
                    <div class="form-group">
                        <label>Submission ID:</label>
                        <input type="text" id="deleteSubmissionId" placeholder="Enter submission ID">
                    </div>
                    <button onclick="deleteSubmission()">Delete Submission</button>
                    <div id="deleteSubmissionResponse" class="response" style="display:none;"></div>
                </div>
            </div>
        </div>

        <script>
            let currentToken = '';

            function showResponse(elementId, data, isError = false) {
                const element = document.getElementById(elementId);
                element.style.display = 'block';
                element.innerHTML = JSON.stringify(data, null, 2);
                element.className = 'response ' + (isError ? 'error' : 'success');
            }

            function getHeaders() {
                const headers = { 'Content-Type': 'application/json' };
                if (currentToken) {
                    headers['Authorization'] = 'Bearer ' + currentToken;
                }
                return headers;
            }

            async function makeRequest(url, options = {}) {
                try {
                    const response = await fetch(url, {
                        ...options,
                        headers: getHeaders()
                    });
                    const data = await response.json();
                    return { success: response.ok, data, status: response.status };
                } catch (error) {
                    return { success: false, data: { error: error.message }, status: 0 };
                }
            }

            async function registerUser() {
                const data = {
                    email: document.getElementById('registerEmail').value,
                    password: document.getElementById('registerPassword').value,
                    name: document.getElementById('registerName').value,
                    role: document.getElementById('registerRole').value,
                    institution: document.getElementById('registerInstitution').value
                };

                const result = await makeRequest('/api/auth/register', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });

                if (result.success && result.data.token) {
                    currentToken = result.data.token;
                    document.getElementById('currentToken').textContent = currentToken;
                    document.getElementById('tokenDisplay').style.display = 'block';
                }

                showResponse('registerResponse', result.data, !result.success);
            }

            async function loginUser() {
                const data = {
                    email: document.getElementById('loginEmail').value,
                    password: document.getElementById('loginPassword').value
                };

                const result = await makeRequest('/api/auth/login', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });

                if (result.success && result.data.token) {
                    currentToken = result.data.token;
                    document.getElementById('currentToken').textContent = currentToken;
                    document.getElementById('tokenDisplay').style.display = 'block';
                }

                showResponse('loginResponse', result.data, !result.success);
            }

            async function getCurrentUser() {
                const result = await makeRequest('/api/auth/me');
                showResponse('userResponse', result.data, !result.success);
            }

            async function classifySubmission() {
                const data = {
                    student_submission: document.getElementById('classifySubmission').value
                };

                const result = await makeRequest('/llm/classify', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });

                showResponse('classifyResponse', result.data, !result.success);
            }

            async function scoreRubric() {
                const data = {
                    student_submission: document.getElementById('rubricSubmission').value
                };

                const result = await makeRequest('/llm/rubric-score', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });

                showResponse('rubricResponse', result.data, !result.success);
            }

            async function generateFeedback() {
                const data = {
                    student_submission: document.getElementById('feedbackSubmission').value
                };

                const result = await makeRequest('/llm/generate-feedback', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });

                showResponse('feedbackResponse', result.data, !result.success);
            }

            async function createAssignment() {
                const data = {
                    title: document.getElementById('assignmentTitle').value,
                    unit_code: document.getElementById('assignmentUnitCode').value,
                    description: document.getElementById('assignmentDescription').value,
                    due_at: document.getElementById('assignmentDueDate').value
                };

                const result = await makeRequest('/api/assignments', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });

                showResponse('createAssignmentResponse', result.data, !result.success);
            }

            async function listAssignments() {
                const result = await makeRequest('/api/assignments');
                showResponse('listAssignmentsResponse', result.data, !result.success);
            }

            async function submitToAssignment() {
                const assignmentId = document.getElementById('submitAssignmentId').value;
                if (!assignmentId) {
                    showResponse('submitResponse', { error: 'Please enter an assignment ID' }, true);
                    return;
                }

                const data = {
                    student_id: document.getElementById('submitStudentId').value,
                    student_name: document.getElementById('submitStudentName').value,
                    content: document.getElementById('submitContent').value
                };

                const result = await makeRequest(\`/api/assignments/\${assignmentId}/submit\`, {
                    method: 'POST',
                    body: JSON.stringify(data)
                });

                showResponse('submitResponse', result.data, !result.success);
            }

            async function getSubmission() {
                const submissionId = document.getElementById('getSubmissionId').value;
                if (!submissionId) {
                    showResponse('getSubmissionResponse', { error: 'Please enter a submission ID' }, true);
                    return;
                }

                const result = await makeRequest(\`/api/submissions/\${submissionId}\`);
                showResponse('getSubmissionResponse', result.data, !result.success);
            }

            async function updateSubmissionStatus() {
                const submissionId = document.getElementById('updateStatusId').value;
                if (!submissionId) {
                    showResponse('updateStatusResponse', { error: 'Please enter a submission ID' }, true);
                    return;
                }

                const data = {
                    status: document.getElementById('updateStatus').value
                };

                const result = await makeRequest(\`/api/submissions/\${submissionId}/status\`, {
                    method: 'PATCH',
                    body: JSON.stringify(data)
                });

                showResponse('updateStatusResponse', result.data, !result.success);
            }

            async function updateAssignment() {
                const assignmentId = document.getElementById('updateAssignmentId').value;
                if (!assignmentId) {
                    showResponse('updateAssignmentResponse', { error: 'Please enter an assignment ID' }, true);
                    return;
                }

                const data = {};
                const title = document.getElementById('updateAssignmentTitle').value;
                const unitCode = document.getElementById('updateAssignmentUnitCode').value;
                const description = document.getElementById('updateAssignmentDescription').value;
                const dueDate = document.getElementById('updateAssignmentDueDate').value;

                if (title) data.title = title;
                if (unitCode) data.unit_code = unitCode;
                if (description) data.description = description;
                if (dueDate) data.due_at = dueDate;

                const result = await makeRequest(\`/api/assignments/\${assignmentId}\`, {
                    method: 'PUT',
                    body: JSON.stringify(data)
                });

                showResponse('updateAssignmentResponse', result.data, !result.success);
            }

            async function deleteAssignment() {
                const assignmentId = document.getElementById('deleteAssignmentId').value;
                if (!assignmentId) {
                    showResponse('deleteAssignmentResponse', { error: 'Please enter an assignment ID' }, true);
                    return;
                }

                const result = await makeRequest(\`/api/assignments/\${assignmentId}\`, {
                    method: 'DELETE'
                });

                showResponse('deleteAssignmentResponse', result.data, !result.success);
            }

            async function updateSubmission() {
                const submissionId = document.getElementById('updateSubmissionId').value;
                if (!submissionId) {
                    showResponse('updateSubmissionResponse', { error: 'Please enter a submission ID' }, true);
                    return;
                }

                const data = {};
                const studentId = document.getElementById('updateSubmissionStudentId').value;
                const studentName = document.getElementById('updateSubmissionStudentName').value;
                const content = document.getElementById('updateSubmissionContent').value;
                const status = document.getElementById('updateSubmissionStatus').value;

                if (studentId) data.student_id = studentId;
                if (studentName) data.student_name = studentName;
                if (content) data.content = content;
                if (status) data.status = status;

                const result = await makeRequest(\`/api/submissions/\${submissionId}\`, {
                    method: 'PUT',
                    body: JSON.stringify(data)
                });

                showResponse('updateSubmissionResponse', result.data, !result.success);
            }

            async function deleteSubmission() {
                const submissionId = document.getElementById('deleteSubmissionId').value;
                if (!submissionId) {
                    showResponse('deleteSubmissionResponse', { error: 'Please enter a submission ID' }, true);
                    return;
                }

                const result = await makeRequest(\`/api/submissions/\${submissionId}\`, {
                    method: 'DELETE'
                });

                showResponse('deleteSubmissionResponse', result.data, !result.success);
            }
        </script>
    </body>
    </html>
  `);
});

// LLM APIs (Mock/Dummy)
app.post('/llm/classify', async (req: Request, res: Response) => {
  try {
    const { student_submission } = req.body;
    const classification = await aiService.classifySubmission(student_submission || '');
    res.json({
      classification: classification.classification,
      confidence: classification.confidence
    });
  } catch (error) {
    res.status(500).json({ error: 'Classification failed' });
  }
});

app.post('/llm/rubric-score', async (req: Request, res: Response) => {
  try {
    const { student_submission } = req.body;
    const rubricScores = await aiService.scoreRubric(student_submission || '');
    
    res.json({
      structure: rubricScores.writing,
      clarity: rubricScores.conceptual,
      relevance: rubricScores.application,
      academic_writing: rubricScores.evaluation
    });
  } catch (error) {
    res.status(500).json({ error: 'Rubric scoring failed' });
  }
});

app.post('/llm/generate-feedback', async (req: Request, res: Response) => {
  try {
    const { student_submission } = req.body;
    const feedback = await aiService.generateFeedback(student_submission || '', 
      { classification: 'Human', confidence: 0.8 }, 
      { conceptual: 3, application: 3, evaluation: 3, writing: 4 }
    );
    res.json({ llm_feedback: feedback });
  } catch (error) {
    res.status(500).json({ error: 'Feedback generation failed' });
  }
});

// Auth APIs
app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name, role = 'educator', institution } = req.body;
    
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }
    
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }
    
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    const user = await User.create({
      email: email.toLowerCase(),
      password: hashedPassword,
      name,
      role,
      institution
    });
    
    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
    tokens.set(token, { userId: (user as any)._id.toString(), role: user.role, email: user.email });
    
    res.status(201).json({
      token,
      role: user.role,
      user: {
        id: (user as any)._id,
        email: user.email,
        name: user.name,
        role: user.role,
        institution: user.institution,
        profile_picture: user.profile_picture,
        profile_image: user.profile_image,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    const user = await User.findOne({ email: email.toLowerCase(), isActive: true });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Always update lastLogin on successful login
    user.lastLogin = new Date();
    await user.save();
    
    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
    tokens.set(token, { userId: (user as any)._id.toString(), role: user.role, email: user.email });
    
    res.json({
      token,
      role: user.role,
      user: {
        id: (user as any)._id,
        email: user.email,
        name: user.name,
        role: user.role,
        institution: user.institution,
        profile_picture: user.profile_picture,
        profile_image: user.profile_image,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/auth/me', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await User.findById(req.user?.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      institution: user.institution,
      profile_picture: user.profile_picture,
      profile_image: user.profile_image,
      lastLogin: user.lastLogin
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user details' });
  }
});

// File upload endpoint for profile images
app.post('/api/auth/profile/upload-image', authMiddleware, upload.single('profile_image'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    
    // Update user's profile_image field
    const user = await User.findByIdAndUpdate(
      req.user!.userId,
      { profile_image: imageUrl },
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      success: true,
      imageUrl: imageUrl,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        institution: user.institution,
        profile_picture: user.profile_picture,
        profile_image: user.profile_image,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('Upload profile image error:', error);
    res.status(500).json({ error: 'Failed to upload profile image' });
  }
});

app.put('/api/auth/profile', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, institution, role, email, profile_picture } = req.body;
    
    // Validate input
    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: 'Name is required' });
    }
    
    // Only allow updating name, institution, email, and profile_picture, role can only be changed by admins
    const updateData: any = {
      name: name.trim(),
    };
    
    if (institution !== undefined) {
      updateData.institution = institution.trim() || null;
    }
    
    if (email !== undefined) {
      // Don't allow empty email since it's required
      if (!email || email.trim().length === 0) {
        return res.status(400).json({ error: 'Email cannot be empty' });
      }
      // Only check for duplicates if email is actually changing
      if (email !== req.user?.email) {
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser && existingUser._id && existingUser._id.toString() !== req.user!.userId) {
          return res.status(400).json({ error: 'Email is already taken' });
        }
      }
      updateData.email = email.toLowerCase();
    }
    
    if (profile_picture !== undefined) {
      updateData.profile_picture = profile_picture;
    }
    
    // Only allow role updates if the user is an admin
    if (role && req.user?.role === 'admin') {
      updateData.role = role;
    }
    
    const user = await User.findByIdAndUpdate(
      req.user!.userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      institution: user.institution,
      profile_picture: user.profile_picture,
      profile_image: user.profile_image,
      lastLogin: user.lastLogin
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Assignment APIs
app.post('/api/assignments', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, unit_code, description, due_at, prompt_text, rubric_criteria } = req.body;
    
    if (!title || !unit_code || !due_at) {
      return res.status(400).json({ error: 'Title, unit code, and due date are required' });
    }
    
    const assignment = await Assignment.create({
      title,
      unit_code,
      description,
      due_at,
      owner_id: req.user!.userId,
      prompt_text,
      rubric_criteria
    });
    
    const assignmentData = assignment.toObject();
    res.status(201).json({ ...assignmentData, id: assignmentData._id });
  } catch (error) {
    console.error('Create assignment error:', error);
    res.status(500).json({ error: 'Failed to create assignment' });
  }
});

app.get('/api/assignments', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status } = req.query;
    
    // Build filter object
    const filter: any = { owner_id: req.user!.userId };
    if (status) {
      filter.status = status;
    }
    
    const assignments = await Assignment.find(filter)
      .sort({ created_at: -1 });
    
    const withCounts = await Promise.all(assignments.map(async (a) => {
      const count = await Submission.countDocuments({ assignment_id: a._id });
      const assignment = a.toObject();
      return { 
        ...assignment, 
        id: assignment._id,
        submissionCount: count
      };
    }));
    
    res.json(withCounts);
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ error: 'Failed to fetch assignments' });
  }
});

// Get assignment by ID
app.get('/api/assignments/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const assignment = await Assignment.findOne({
      _id: req.params.id,
      owner_id: req.user!.userId
    });
    
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    
    const assignmentData = assignment.toObject();
    res.json({ ...assignmentData, id: assignmentData._id });
  } catch (error) {
    console.error('Get assignment error:', error);
    res.status(500).json({ error: 'Failed to fetch assignment' });
  }
});

// Update assignment
app.put('/api/assignments/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const assignment = await Assignment.findOneAndUpdate(
      { _id: req.params.id, owner_id: req.user!.userId },
      req.body,
      { new: true }
    );
    
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    
    const assignmentData = assignment.toObject();
    res.json({ ...assignmentData, id: assignmentData._id });
  } catch (error) {
    console.error('Update assignment error:', error);
    res.status(500).json({ error: 'Failed to update assignment' });
  }
});

// Delete assignment
app.delete('/api/assignments/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const assignment = await Assignment.findOneAndDelete({
      _id: req.params.id,
      owner_id: req.user!.userId
    });
    
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    
    // Delete related submissions and evaluations
    const submissions = await Submission.find({ assignment_id: req.params.id });
    const submissionIds = submissions.map(s => s._id);
    
    await Evaluation.deleteMany({ submission_id: { $in: submissionIds } });
    await Submission.deleteMany({ assignment_id: req.params.id });
    await File.deleteMany({ assignment_id: req.params.id });
    
    res.status(204).end();
  } catch (error) {
    console.error('Delete assignment error:', error);
    res.status(500).json({ error: 'Failed to delete assignment' });
  }
});

app.post('/api/assignments/:id/submit', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { student_id, student_name, content, file_url, chat_log } = req.body;
    
    if (!student_id || !content) {
      return res.status(400).json({ error: 'Student ID and content are required' });
    }
    
    const assignment = await Assignment.findOne({
      _id: req.params.id,
      owner_id: req.user!.userId
    });
    
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    
    const submission = await Submission.create({
      assignment_id: new mongoose.Types.ObjectId(req.params.id),
      student_id,
      student_name,
      content,
      file_url,
      chat_log,
      prompt_text: assignment.prompt_text,
      status: 'submitted',
      submitted_at: new Date()
    });
    
    // Run LLM evaluation
    try {
      const aiEvaluation = await aiService.evaluateSubmission(content || '');
      
      const evaluation = {
        submission_id: submission._id,
        classification: aiEvaluation.classification.classification,
        confidence: aiEvaluation.classification.confidence,
        rubric_scores: aiEvaluation.rubric_scores,
        llm_feedback: aiEvaluation.ai_feedback,
        evaluated_by: req.user!.userId,
        evaluation_history: [{
          timestamp: new Date(),
          classification: aiEvaluation.classification.classification,
          confidence: aiEvaluation.classification.confidence,
          rubric_scores: aiEvaluation.rubric_scores,
          llm_feedback: aiEvaluation.ai_feedback
        }]
      };
      
      await Evaluation.create(evaluation);
    } catch (error) {
      console.error('LLM evaluation failed:', error);
      await Evaluation.create({
        submission_id: submission._id,
        classification: 'Human',
        confidence: 0.7,
        rubric_scores: { conceptual: 3, application: 3, evaluation: 3, writing: 3 },
        llm_feedback: 'Evaluation pending. Please review manually.',
        evaluated_by: req.user!.userId,
        evaluation_history: []
      });
    }
    
    const submissionData = submission.toObject();
    res.status(201).json({ ...submissionData, id: submissionData._id });
  } catch (error) {
    console.error('Submit assignment error:', error);
    res.status(500).json({ error: 'Failed to submit assignment' });
  }
});

// Submission APIs
app.get('/api/submissions', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userAssignments = await Assignment.find({ owner_id: req.user!.userId }).select('_id');
    const assignmentIds = userAssignments.map(a => a._id);
    
    // Check if assignment filter is provided
    const assignmentFilter = req.query.assignment as string;
    let queryFilter: any = { assignment_id: { $in: assignmentIds } };
    
    // If assignment filter is provided, filter by specific assignment
    if (assignmentFilter) {
      // Verify the assignment belongs to the user
      const targetAssignment = await Assignment.findOne({
        _id: assignmentFilter,
        owner_id: req.user!.userId
      });
      
      if (!targetAssignment) {
        return res.status(404).json({ error: 'Assignment not found or access denied' });
      }
      
      queryFilter = { assignment_id: assignmentFilter };
    }
    
    const submissions = await Submission.find(queryFilter)
      .sort({ created_at: -1 })
      .populate('assignment_id', 'title unit_code');
    
    const result = await Promise.all(submissions.map(async (s) => {
      const evalDoc = await Evaluation.findOne({ submission_id: s._id });
      const submission = s.toObject();
      return {
        ...submission,
        id: submission._id,
        assignment: s.assignment_id
          ? { title: (s.assignment_id as any).title, unit_code: (s.assignment_id as any).unit_code }
          : undefined,
        evaluation: evalDoc
          ? {
              classification: evalDoc.classification,
              confidence: evalDoc.confidence,
              rubric_scores: evalDoc.rubric_scores,
              llm_feedback: evalDoc.llm_feedback,
              teacher_notes: evalDoc.teacher_notes,
              evaluation_history: evalDoc.evaluation_history
            }
          : null,
      };
    }));
    
    res.json(result);
  } catch (error) {
    console.error('Get submissions error:', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

app.get('/api/submissions/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate('assignment_id');
    
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }
    
    const assignment = await Assignment.findOne({
      _id: submission.assignment_id,
      owner_id: req.user!.userId
    });
    
    if (!assignment) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const evaluation = await Evaluation.findOne({ submission_id: submission._id });
    const submissionData = submission.toObject();
    
    res.json({
      ...submissionData,
      id: submissionData._id,
      assignment: submission.assignment_id
        ? { title: (submission.assignment_id as any).title, unit_code: (submission.assignment_id as any).unit_code }
        : undefined,
      evaluation: evaluation ? {
        classification: evaluation.classification,
        confidence: evaluation.confidence,
        rubric_scores: evaluation.rubric_scores,
        llm_feedback: evaluation.llm_feedback,
        teacher_notes: evaluation.teacher_notes,
        evaluation_history: evaluation.evaluation_history
      } : null
    });
  } catch (error) {
    console.error('Get submission error:', error);
    res.status(500).json({ error: 'Failed to fetch submission' });
  }
});

app.patch('/api/submissions/:id/status', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, teacher_notes } = req.body;
    
    if (!status || !['draft', 'submitted', 'reviewed', 'needs_followup', 'archived'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }
    
    const assignment = await Assignment.findOne({
      _id: submission.assignment_id,
      owner_id: req.user!.userId
    });
    
    if (!assignment) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Update submission status
    submission.status = status;
    submission.reviewed_at = new Date();
    submission.reviewed_by = new mongoose.Types.ObjectId(req.user!.userId);
    await submission.save();
    
    // Update or create evaluation with teacher notes
    let evaluation = await Evaluation.findOne({ submission_id: submission._id });
    if (!evaluation) {
      evaluation = new Evaluation({
        submission_id: submission._id,
        classification: 'Human', // Default classification
        confidence: 1.0,
        rubric_scores: {},
        teacher_notes: teacher_notes || '',
        evaluated_by: new mongoose.Types.ObjectId(req.user!.userId)
      });
    } else {
      if (teacher_notes !== undefined) {
        evaluation.teacher_notes = teacher_notes;
      }
      evaluation.evaluated_by = new mongoose.Types.ObjectId(req.user!.userId);
    }
    await evaluation.save();
    
    // Populate the evaluation data for the response
    const submissionData = submission.toObject();
    const evaluationData = evaluation.toObject();
    
    res.json({ 
      ...submissionData, 
      id: submissionData._id,
      evaluation: {
        classification: evaluationData.classification,
        confidence: evaluationData.confidence,
        rubric_scores: evaluationData.rubric_scores,
        llm_feedback: evaluationData.llm_feedback,
        teacher_notes: evaluationData.teacher_notes,
        evaluation_history: evaluationData.evaluation_history
      }
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// Update AI feedback
app.patch('/api/submissions/:id/ai-feedback', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { llm_feedback } = req.body;
    
    if (llm_feedback === undefined) {
      return res.status(400).json({ error: 'AI feedback is required' });
    }
    
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }
    
    // Verify user owns the assignment
    const assignment = await Assignment.findOne({
      _id: submission.assignment_id,
      owner_id: req.user!.userId
    });
    
    if (!assignment) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Update or create evaluation with AI feedback
    let evaluation = await Evaluation.findOne({ submission_id: submission._id });
    if (!evaluation) {
      evaluation = new Evaluation({
        submission_id: submission._id,
        classification: 'Human', // Default classification
        confidence: 1.0,
        rubric_scores: {},
        llm_feedback: llm_feedback,
        evaluated_by: new mongoose.Types.ObjectId(req.user!.userId)
      });
    } else {
      evaluation.llm_feedback = llm_feedback;
      evaluation.evaluated_by = new mongoose.Types.ObjectId(req.user!.userId);
      
      // Add to evaluation history
      evaluation.evaluation_history.push({
        timestamp: new Date(),
        classification: evaluation.classification,
        confidence: evaluation.confidence,
        rubric_scores: evaluation.rubric_scores,
        llm_feedback: llm_feedback,
        teacher_notes: evaluation.teacher_notes
      });
    }
    await evaluation.save();
    
    const evaluationData = evaluation.toObject();
    res.json({
      llm_feedback: evaluationData.llm_feedback,
      evaluation_history: evaluationData.evaluation_history
    });
  } catch (error) {
    console.error('Update AI feedback error:', error);
    res.status(500).json({ error: 'Failed to update AI feedback' });
  }
});

// Update submission
app.put('/api/submissions/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }
    
    // Verify user owns the assignment
    const assignment = await Assignment.findOne({
      _id: submission.assignment_id,
      owner_id: req.user!.userId
    });
    
    if (!assignment) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Update submission fields
    const allowedFields = ['student_id', 'student_name', 'content', 'file_url', 'chat_log', 'status'];
    const updateData: any = {};
    
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }
    
    // If status is being updated, add teacher notes if provided
    if (req.body.status && req.body.teacher_notes) {
      const evaluation = await Evaluation.findOne({ submission_id: submission._id });
      if (evaluation) {
        evaluation.teacher_notes = req.body.teacher_notes;
        await evaluation.save();
      }
    }
    
    const updatedSubmission = await Submission.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );
    
    const submissionData = updatedSubmission!.toObject();
    res.json({ ...submissionData, id: submissionData._id });
  } catch (error) {
    console.error('Update submission error:', error);
    res.status(500).json({ error: 'Failed to update submission' });
  }
});

// Delete submission
app.delete('/api/submissions/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }
    
    // Verify user owns the assignment
    const assignment = await Assignment.findOne({
      _id: submission.assignment_id,
      owner_id: req.user!.userId
    });
    
    if (!assignment) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    await Evaluation.deleteOne({ submission_id: submission._id });
    await Submission.deleteOne({ _id: submission._id });
    await File.deleteMany({ submission_id: submission._id });
    
    res.status(204).end();
  } catch (error) {
    console.error('Delete submission error:', error);
    res.status(500).json({ error: 'Failed to delete submission' });
  }
});

// User management APIs (admin only)
app.get('/api/users', authMiddleware, adminMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const users = await User.find().select('-password').sort({ created_at: -1 });
    res.json(users.map(user => ({
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      institution: user.institution,
      lastLogin: user.lastLogin,
      created_at: user.created_at
    })));
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.get('/api/users/:id', authMiddleware, adminMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      institution: user.institution,
      lastLogin: user.lastLogin,
      created_at: user.created_at
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

app.put('/api/users/:id', authMiddleware, adminMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, email, role, institution } = req.body;
    
    const updateData: any = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (role) updateData.role = role;
    if (institution !== undefined) updateData.institution = institution;
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      institution: user.institution,
      lastLogin: user.lastLogin,
      created_at: user.created_at
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

app.delete('/api/users/:id', authMiddleware, adminMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// Import and add JSON assignment routes
import assignmentRoutes from './routes/assignments.js';
import rubricEvaluationRoutes from './routes/rubric-evaluation.js';
import pdfSubmissionRoutes, { initializeModels } from './routes/pdf-submission.js';

// Initialize models for PDF submission routes after they're defined
initializeModels();

app.use('/api/json-assignments', assignmentRoutes);
app.use('/api/rubric-evaluation', rubricEvaluationRoutes);
app.use('/api/pdf-submission', pdfSubmissionRoutes);

// Start server
const port = process.env.PORT || 4000;

connectDb().then(() => {
  const dbType = process.env.USE_IN_MEMORY_DB === 'true' ? 'IN-MEMORY' : 'PERSISTENT';
  app.listen(port, () => {
    console.log(`AAIE API listening on http://localhost:${port}`);
    console.log(`Database: ${dbType} MongoDB`);
    console.log('LLM APIs: DUMMY/MOCK implementation');
    console.log('Other APIs: Production ready');
    console.log('Interactive API testing available at: http://localhost:4000');
  });
}).catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
