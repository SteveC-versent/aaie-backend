import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import dotenv from 'dotenv';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { AIService } from './ai-service.js';
import logger from './utils/logger.js';

// Load environment variables
dotenv.config();

// LLM Pipeline Configuration
const LLM_PIPELINE_URL = process.env.LLM_PIPELINE_URL || 'http://localhost:8000';
logger.info(`LLM Pipeline URL: ${LLM_PIPELINE_URL}`);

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

const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback): void => {
  // Allow only image files
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    // Reject non-image files (provide false to indicate rejection).
    // Some multer type definitions are strict about the error parameter,
    // so pass `null` for the error and `false` for accept to avoid type errors.
    cb(null, false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  }
});

// Serve uploaded files statically
app.use('/uploads', express.static(uploadsDir));

// Token auth extracted to middleware/token-auth
import { tokens, authMiddleware as tokenAuthMiddleware } from './middleware/token-auth.js';

// Type definitions (import `User`; index imports register models as a side effect)
import { User } from './models/v1';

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
      logger.info('Connected to in-memory MongoDB');
    } else {
      // Use real MongoDB database
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/aaie';
      await mongoose.connect(mongoUri);
      logger.info(`Connected to MongoDB at ${mongoUri}`);
    }
  } catch (err) {
    logger.error('DB connection failed:', (err as Error).message);
    process.exit(1);
  }
}

// Models loaded from `models/v1`

// Mock AI Service - DISABLED (using real AIService now)
/* class MockAIService {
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

  async evaluateSubmissionLocal(content: string): Promise<{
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
} */

const aiService = AIService.getInstance();
    
// Middleware
// Reuse token-auth middleware
const authMiddleware = tokenAuthMiddleware as unknown as (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;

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
    llmService: 'real-gemini-api',
    llmPipelineUrl: LLM_PIPELINE_URL,
    database: 'connected'
  });
});

// Interactive API Documentation
// Guard for rendering the v2 STUD_MODE dev flow in the interactive page
// Only show the dev flow when explicitly running in development with STUD_MODE and API_VERSION=v2
const showV2DevFlow = String(process.env.STUD_MODE || 'false') === 'true' && String(process.env.API_VERSION || '') === 'v2' && String(process.env.NODE_ENV || '') === 'development';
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
            .v2stud-section { margin-top: 16px; padding: 12px; border-radius: 6px; background: #f0fcff; border: 1px dashed #17a2b8; }
            .v2stud-section h4 { margin: 0 0 8px 0; color: #0f6f87; }
            .v2stud-run { background: #17a2b8; color: white; padding: 8px 12px; border: none; border-radius: 4px; cursor: pointer; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>AAIE Backend API - Interactive Testing</h1>
            
            <div class="mock-notice" style="background: #d4edda; border: 1px solid #c3e6cb; color: #155724;">
                <strong> LLM Integration Status:</strong> Real LLM pipeline is now active with Gemini API! All LLM APIs use real AI evaluation.
            </div>

            <div class="api-section" style="background: #f8f9fa; border: 2px solid #007bff;">
                <h2> Quick Access Links</h2>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 20px 0;">
                    <div style="text-align: center; padding: 15px; background: white; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                        <h4 style="margin: 0 0 10px 0; color: #007bff;">Frontend</h4>
                        <a href="http://localhost:5173" target="_blank" style="color: #007bff; text-decoration: none;"> AAIE Frontend</a>
                    </div>
                    <div style="text-align: center; padding: 15px; background: white; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                        <h4 style="margin: 0 0 10px 0; color: #28a745;">LLM Pipeline</h4>
                        <a href="http://localhost:8000/docs" target="_blank" style="color: #28a745; text-decoration: none;"> LLM API Docs</a>
                    </div>
                    <div style="text-align: center; padding: 15px; background: white; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                        <h4 style="margin: 0 0 10px 0; color: #6f42c1;">Backend API</h4>
                        <a href="http://localhost:4000/health" target="_blank" style="color: #6f42c1; text-decoration: none;"> Health Check</a>
                    </div>
                    <div style="text-align: center; padding: 15px; background: white; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                        <h4 style="margin: 0 0 10px 0; color: #dc3545;">Test Integration</h4>
                        <button onclick="runIntegrationTest()" style="background: #dc3545; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer;"> Test All APIs</button>
                    </div>
                </div>
            </div>

            <div class="api-section">
                <h2> System Status & Health Checks</h2>
                
                <div class="api-form">
                    <h3>System Health Check</h3>
                    <button onclick="checkSystemHealth()">Check All Services</button>
                    <div id="healthResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>LLM Pipeline Status</h3>
                    <button onclick="checkLLMPipeline()">Check LLM Pipeline</button>
                    <div id="llmPipelineResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Database Connection</h3>
                    <button onclick="checkDatabase()">Check Database</button>
                    <div id="databaseResponse" class="response" style="display:none;"></div>
                </div>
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

            ${showV2DevFlow ? `
            <div class="api-section v2stud-section">
                <h2> v2 STUD_MODE Dev Flow</h2>
                <div>
                    <h4>Isolated v2 dev runner</h4>
                    <div style="font-size:13px;color:#155;margin-bottom:8px">Runs a minimal create → submit → fetch → evaluate → rc-profile → status sequence against <code>/api/v2</code> endpoints. Safe for dev only.</div>
                    <button id="v2studRunBtn" class="v2stud-run">Run v2 STUD Flow</button>
                    <div id="v2studResponse" class="response" style="display:none;margin-top:8px;"></div>
                </div>
            </div>
            ` : ''}

            <div class="api-section">
                <h2> LLM Pipeline APIs (Real Gemini API)</h2>
                
                <div class="api-form">
                    <h3>1. AI Classification</h3>
                    <div class="form-group">
                        <label>Domain:</label>
                        <select id="llmDomain">
                            <option value="Accounting">Accounting</option>
                            <option value="Engineering">Engineering</option>
                            <option value="IT">IT</option>
                            <option value="Psychology">Psychology</option>
                            <option value="Teaching">Teaching</option>
                            <option value="accounting">Accounting</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Assignment Prompt:</label>
                        <textarea id="llmPrompt" rows="2">Analyze the impact of blockchain technology on financial reporting.</textarea>
                    </div>
                    <div class="form-group">
                        <label>Student Submission:</label>
                        <textarea id="llmSubmission" rows="4">Blockchain technology has the potential to revolutionize financial reporting by providing immutable records and real-time verification. This technology can enhance transparency and reduce fraud in financial statements.</textarea>
                    </div>
                    <button onclick="testLLMClassification()">Test AI Classification</button>
                    <div id="llmClassifyResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>2. Confidence Scoring</h3>
                    <div class="form-group">
                        <label>Domain:</label>
                        <select id="confidenceDomain">
                            <option value="Accounting">Accounting</option>
                            <option value="Engineering">Engineering</option>
                            <option value="IT">IT</option>
                            <option value="Psychology">Psychology</option>
                            <option value="Teaching">Teaching</option>
                            <option value="accounting">Accounting</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Assignment Prompt:</label>
                        <textarea id="confidencePrompt" rows="2">Evaluate this submission for quality and authenticity.</textarea>
                    </div>
                    <div class="form-group">
                        <label>Student Submission:</label>
                        <textarea id="confidenceSubmission" rows="4">This is a comprehensive analysis of the topic. I have thoroughly researched the subject matter and provided detailed insights based on my understanding.</textarea>
                    </div>
                    <button onclick="testLLMConfidence()">Test Confidence Scoring</button>
                    <div id="llmConfidenceResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>3. Rubric-Based Evaluation</h3>
                    <div class="form-group">
                        <label>Domain:</label>
                        <select id="rubricDomain">
                            <option value="Accounting">Accounting</option>
                            <option value="Engineering">Engineering</option>
                            <option value="IT">IT</option>
                            <option value="Psychology">Psychology</option>
                            <option value="Teaching">Teaching</option>
                            <option value="accounting">Accounting</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Assignment Prompt:</label>
                        <textarea id="rubricPrompt" rows="2">Evaluate this submission against the rubric criteria for understanding, analysis, and writing quality.</textarea>
                    </div>
                    <div class="form-group">
                        <label>Student Submission:</label>
                        <textarea id="rubricSubmission" rows="4">This submission demonstrates a clear understanding of the key concepts. The analysis is thorough and well-structured, with good use of examples and evidence to support the arguments presented.</textarea>
                    </div>
                    <button onclick="testLLMRubric()">Test Rubric Evaluation</button>
                    <div id="llmRubricResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>4. Comprehensive Feedback</h3>
                    <div class="form-group">
                        <label>Domain:</label>
                        <select id="feedbackDomain">
                            <option value="Accounting">Accounting</option>
                            <option value="Engineering">Engineering</option>
                            <option value="IT">IT</option>
                            <option value="Psychology">Psychology</option>
                            <option value="Teaching">Teaching</option>
                            <option value="accounting">Accounting</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Assignment Prompt:</label>
                        <textarea id="feedbackPrompt" rows="2">Provide comprehensive feedback on this submission, including strengths, weaknesses, and improvement suggestions.</textarea>
                    </div>
                    <div class="form-group">
                        <label>Student Submission:</label>
                        <textarea id="feedbackSubmission" rows="4">This is my analysis of the topic. I think the main points are important and I have tried to explain them clearly. There are some areas that could be improved but overall I believe this covers the key concepts.</textarea>
                    </div>
                    <button onclick="testLLMFeedback()">Test Comprehensive Feedback</button>
                    <div id="llmFeedbackResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>5. Complete Evaluation (All-in-One)</h3>
                    <div class="form-group">
                        <label>Domain:</label>
                        <select id="evaluateDomain">
                            <option value="Accounting">Accounting</option>
                            <option value="Engineering">Engineering</option>
                            <option value="IT">IT</option>
                            <option value="Psychology">Psychology</option>
                            <option value="Teaching">Teaching</option>
                            <option value="accounting">Accounting</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Assignment Prompt:</label>
                        <textarea id="evaluatePrompt" rows="2">Provide a complete evaluation of this submission including classification, confidence, rubric scores, and comprehensive feedback.</textarea>
                    </div>
                    <div class="form-group">
                        <label>Student Submission:</label>
                        <textarea id="evaluateSubmission" rows="4">This submission presents a detailed analysis of the topic with clear arguments and supporting evidence. The writing is well-structured and demonstrates good understanding of the key concepts.</textarea>
                    </div>
                    <button onclick="testLLMEvaluation()">Test Complete Evaluation</button>
                    <div id="llmEvaluateResponse" class="response" style="display:none;"></div>
                </div>
            </div>

            <div class="api-section">
                <h2> PDF Submission & Rubric Evaluation APIs</h2>
                
                <div class="api-form">
                    <h3>1. PDF Submission (with LLM Classification)</h3>
                    <div class="form-group">
                        <label>Assignment ID:</label>
                        <input type="text" id="pdfAssignmentId" placeholder="Enter assignment ID">
                    </div>
                    <div class="form-group">
                        <label>Student ID:</label>
                        <input type="text" id="pdfStudentId" value="student1">
                    </div>
                    <div class="form-group">
                        <label>Student Name:</label>
                        <input type="text" id="pdfStudentName" value="John Doe">
                    </div>
                    <div class="form-group">
                        <label>PDF File:</label>
                        <input type="file" id="pdfFile" accept=".pdf">
                    </div>
                    <button onclick="testPDFSubmission()">Test PDF Submission</button>
                    <div id="pdfSubmissionResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>2. Text Submission with Rubric Evaluation</h3>
                    <div class="form-group">
                        <label>Domain:</label>
                        <select id="textDomain">
                            <option value="Accounting">Accounting</option>
                            <option value="Engineering">Engineering</option>
                            <option value="IT">IT</option>
                            <option value="Psychology">Psychology</option>
                            <option value="Teaching">Teaching</option>
                            <option value="accounting">Accounting</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Student ID:</label>
                        <input type="text" id="textStudentId" value="student1">
                    </div>
                    <div class="form-group">
                        <label>Student Submission:</label>
                        <textarea id="textSubmission" rows="6">This is a comprehensive analysis of the topic. I have thoroughly researched the subject matter and provided detailed insights based on my understanding of the key concepts.</textarea>
                    </div>
                    <button onclick="testRubricEvaluation()">Test Rubric Evaluation</button>
                    <div id="rubricEvaluationResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>3. Backend LLM Integration Test</h3>
                    <div class="form-group">
                        <label>Domain:</label>
                        <select id="backendDomain">
                            <option value="Accounting">Accounting</option>
                            <option value="Engineering">Engineering</option>
                            <option value="IT">IT</option>
                            <option value="Psychology">Psychology</option>
                            <option value="Teaching">Teaching</option>
                            <option value="accounting">Accounting</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Assignment Prompt:</label>
                        <textarea id="backendPrompt" rows="2">Evaluate this submission for quality and authenticity.</textarea>
                    </div>
                    <div class="form-group">
                        <label>Student Submission:</label>
                        <textarea id="backendSubmission" rows="4">This is my personal analysis. I believe that we need to consider multiple perspectives when examining this issue.</textarea>
                    </div>
                    <button onclick="testBackendLLM()">Test Backend LLM Integration</button>
                    <div id="backendLLMResponse" class="response" style="display:none;"></div>
                </div>
            </div>

            <div class="api-section">
                <h2>Assignment APIs</h2>
                
                <div class="api-form">
                    <h3>Create Test Assignment (for PDF Submission)</h3>
                    <div class="form-group">
                        <label>Title:</label>
                        <input type="text" id="testAssignmentTitle" value="Test Assignment for PDF Submission">
                    </div>
                    <div class="form-group">
                        <label>Unit Code (Domain):</label>
                        <select id="testAssignmentUnitCode">
                            <option value="accounting">Accounting</option>
                            <option value="engineering">Engineering</option>
                            <option value="it">IT</option>
                            <option value="psychology">Psychology</option>
                            <option value="teaching">Teaching</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Description:</label>
                        <textarea id="testAssignmentDescription" rows="3">Test assignment for PDF submission with LLM classification</textarea>
                    </div>
                    <button onclick="createTestAssignment()">Create Test Assignment</button>
                    <div id="testAssignmentResponse" class="response" style="display:none;"></div>
                </div>
                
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
                        <label>Domain:</label>
                        <select id="submitDomain">
                            <option value="accounting">Accounting</option>
                            <option value="engineering">Engineering</option>
                            <option value="it">IT</option>
                            <option value="psychology">Psychology</option>
                            <option value="teaching">Teaching</option>
                        </select>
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
                <h2>Assignment API v2</h2>

                <div class="api-form">
                    <h3>PDF Pre-processing (Parse PDF without saving)</h3>
                    <div class="form-group">
                        <label>PDF File:</label>
                        <input type="file" id="v2ParsePdfFile" accept=".pdf">
                    </div>
                    <button onclick="testV2ParsePdf()">Parse PDF</button>
                    <div id="v2ParsePdfResponse" class="response" style="display:none;"></div>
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
                    <h3>Update Assignment V2 (PUT)</h3>
                    <div class="form-group">
                        <label>Assignment ID:</label>
                        <input type="text" id="v2_assignment_id_update" placeholder="Enter assignment ID">
                    </div>
                    <div class="form-group">
                        <label>Title:</label>
                        <input type="text" id="v2_title" placeholder="Enter title">
                    </div>
                    <div class="form-group">
                        <label>Unit Code:</label>
                        <input type="text" id="v2_unit_code" placeholder="Enter unit code">
                    </div>
                    <div class="form-group">
                        <label>Due At (ISO date):</label>
                        <input type="text" id="v2_due_at" placeholder="2024-12-31T23:59:59Z">
                    </div>
                    <div class="form-group">
                        <label>Domain:</label>
                        <input type="text" id="v2_domain" placeholder="Enter domain">
                    </div>
                    <div class="form-group">
                        <label>Description:</label>
                        <textarea id="v2_assignment_description" placeholder="Enter assignment description"></textarea>
                    </div>
                    <button onclick="updateAssignmentV2()">Update Assignment V2</button>
                    <div id="updateAssignmentV2Response" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Delete Assignment V2 (DELETE)</h3>
                    <div class="form-group">
                        <label>Assignment ID:</label>
                        <input type="text" id="v2_assignment_id_delete" placeholder="Enter assignment ID">
                    </div>
                    <button onclick="deleteAssignmentV2()">Delete Assignment V2</button>
                    <div id="deleteAssignmentV2Response" class="response" style="display:none;"></div>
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

            <div class="api-section">
                <h2>Version 2 Submission APIs</h2>

                <div class="api-form">
                    <h3>List v2 Submissions</h3>
                    <button onclick="listV2Submissions()">List v2 Submissions</button>
                    <div id="listV2SubmissionsResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Get v2 Submission</h3>
                    <div class="form-group">
                        <label>Submission ID:</label>
                        <input type="text" id="getV2SubmissionId" placeholder="Enter submission ID">
                    </div>
                    <button onclick="getV2Submission()">Get v2 Submission</button>
                    <div id="getV2SubmissionResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Get v2 Submission Status</h3>
                    <div class="form-group">
                        <label>Submission ID:</label>
                        <input type="text" id="getV2StatusId" placeholder="Enter submission ID">
                    </div>
                    <button onclick="getV2SubmissionStatus()">Get v2 Status</button>
                    <div id="getV2StatusResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Update v2 Submission Status</h3>
                    <div class="form-group">
                        <label>Submission ID:</label>
                        <input type="text" id="updateV2StatusId" placeholder="Enter submission ID">
                    </div>
                    <div class="form-group">
                        <label>Status:</label>
                        <select id="updateV2Status">
                            <option value="draft">Draft</option>
                            <option value="submitted">Submitted</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="needs_followup">Needs Follow-up</option>
                            <option value="archived">Archived</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Educator Notes (optional):</label>
                        <input type="text" id="updateV2EducatorNotes">
                    </div>
                    <button onclick="updateV2SubmissionStatus()">Update v2 Status</button>
                    <div id="updateV2StatusResponse" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Delete v2 Submission</h3>
                    <div class="form-group">
                        <label>Submission ID:</label>
                        <input type="text" id="deleteV2SubmissionId" placeholder="Enter submission ID">
                    </div>
                    <button onclick="deleteV2Submission()">Delete v2 Submission</button>
                    <div id="deleteV2SubmissionResponse" class="response" style="display:none;"></div>
                </div>
                
                <div class="api-form">
                    <h3>Submit v2 Text Submission to Assignment</h3>
                    <div class="form-group">
                        <label>Assignment ID:</label>
                        <input type="text" id="v2SubmitAssignmentId" placeholder="Enter assignment ID">
                    </div>
                    <div class="form-group">
                        <label>Student ID:</label>
                        <input type="text" id="v2SubmitStudentId" value="student1">
                    </div>
                    <div class="form-group">
                        <label>Student Name:</label>
                        <input type="text" id="v2SubmitStudentName" value="Test Student">
                    </div>
                    <div class="form-group">
                        <label>Final Submission:</label>
                        <textarea id="v2SubmitFinalSubmission" rows="6">This is a sample submission for interactive testing.</textarea>
                    </div>
                    <div class="form-group">
                        <label>Chat Log (optional, JSON array of {role,message}):</label>
                        <textarea id="v2SubmitChatLog" rows="4" placeholder='[{"role":"user","message":"..."}]'></textarea>
                    </div>
                    <button onclick="submitV2Assignment()">Submit v2 Assignment</button>
                    <div id="submitV2Response" class="response" style="display:none;"></div>
                </div>
                
                <div class="api-form">
                    <h3>Manually Re-run Evaluation for v2 Submission</h3>
                    <div class="form-group">
                        <label>Submission ID:</label>
                        <input type="text" id="evalV2SubmissionId" placeholder="Enter submission ID">
                    </div>
                    <button onclick="reRunEvaluation()">Manually Re-run Evaluation</button>
                    <div id="evaluateV2Response" class="response" style="display:none;"></div>
                </div>

                <div class="api-form">
                    <h3>Manually Re-run RcProfile for v2 Submission</h3>
                    <div class="form-group">
                        <label>Submission ID:</label>
                        <input type="text" id="rcProfileV2SubmissionId" placeholder="Enter submission ID">
                    </div>
                    <button onclick="reRunRcProfile()">Re-run RcProfile</button>
                    <div id="rcProfileV2Response" class="response" style="display:none;"></div>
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

            function getToken() {
                return localStorage.getItem('AAIE_TOKEN') || window.AAIE_TOKEN || currentToken;
            }

            function authHeaders() {
                const token = getToken();
                const headers = { 'Content-Type': 'application/json' };
                if (token) {
                    headers['Authorization'] = 'Bearer ' + token;
                }
                return headers;
            }

            function getHeaders() {
                const headers = { 'Content-Type': 'application/json' };
                if (currentToken) {
                    headers['Authorization'] = 'Bearer ' + currentToken;
                }
                return headers;
            }

            // Health Check Functions
            async function checkSystemHealth() {
                try {
                    const response = await fetch('/health');
                    const result = await response.json();
                    showResponse('healthResponse', result, !response.ok);
                } catch (error) {
                    showResponse('healthResponse', { error: error.message }, true);
                }
            }

            async function checkLLMPipeline() {
                try {
                    const response = await fetch('http://localhost:8000/docs');
                    if (response.ok) {
                        showResponse('llmPipelineResponse', { 
                            status: 'healthy', 
                            message: 'LLM Pipeline is running and accessible',
                            url: 'http://localhost:8000/docs'
                        }, false);
                    } else {
                        showResponse('llmPipelineResponse', { 
                            status: 'unhealthy', 
                            error: 'LLM Pipeline is not accessible',
                            statusCode: response.status
                        }, true);
                    }
                } catch (error) {
                    showResponse('llmPipelineResponse', { 
                        status: 'unhealthy', 
                        error: 'LLM Pipeline is not running: ' + error.message
                    }, true);
                }
            }

            async function checkDatabase() {
                try {
                    const response = await fetch('/health');
                    const result = await response.json();
                    if (result.database === 'connected') {
                        showResponse('databaseResponse', { 
                            status: 'healthy', 
                            message: 'Database connection is active',
                            environment: result.environment
                        }, false);
                    } else {
                        showResponse('databaseResponse', { 
                            status: 'unhealthy', 
                            error: 'Database connection failed'
                        }, true);
                    }
                } catch (error) {
                    showResponse('databaseResponse', { 
                        status: 'unhealthy', 
                        error: 'Database check failed: ' + error.message
                    }, true);
                }
            }

            async function runIntegrationTest() {
                const results = {
                    timestamp: new Date().toISOString(),
                    tests: {}
                };

                // Test 1: Backend Health
                try {
                    const response = await fetch('/health');
                    results.tests.backend = {
                        status: response.ok ? 'PASS' : 'FAIL',
                        statusCode: response.status,
                        data: await response.json()
                    };
                } catch (error) {
                    results.tests.backend = {
                        status: 'FAIL',
                        error: error.message
                    };
                }

                // Test 2: LLM Pipeline Health
                try {
                    const response = await fetch('http://localhost:8000/docs');
                    results.tests.llmPipeline = {
                        status: response.ok ? 'PASS' : 'FAIL',
                        statusCode: response.status,
                        message: response.ok ? 'LLM Pipeline accessible' : 'LLM Pipeline not accessible'
                    };
                } catch (error) {
                    results.tests.llmPipeline = {
                        status: 'FAIL',
                        error: error.message
                    };
                }

                // Test 3: LLM Classification
                try {
                    const testData = {
                        domain: 'Accounting',
                        prompt: 'Test classification',
                        rubric: { rubric_id: 'test', criteria: [] },
                        submission: 'This is a test submission for classification.'
                    };
                    const response = await fetch('http://localhost:8000/api/v1/classification', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(testData)
                    });
                    results.tests.llmClassification = {
                        status: response.ok ? 'PASS' : 'FAIL',
                        statusCode: response.status,
                        data: response.ok ? await response.json() : await response.text()
                    };
                } catch (error) {
                    results.tests.llmClassification = {
                        status: 'FAIL',
                        error: error.message
                    };
                }

                // Test 4: Backend LLM Integration
                try {
                    const testData = {
                        content: 'This is a test submission for backend integration.',
                        domain: 'accounting',
                        prompt: 'Test backend integration'
                    };
                    const response = await fetch('/llm/classify', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(testData)
                    });
                    results.tests.backendLLM = {
                        status: response.ok ? 'PASS' : 'FAIL',
                        statusCode: response.status,
                        data: response.ok ? await response.json() : await response.text()
                    };
                } catch (error) {
                    results.tests.backendLLM = {
                        status: 'FAIL',
                        error: error.message
                    };
                }

                // Display results
                const summary = Object.values(results.tests).filter(test => test.status === 'PASS').length + 
                               ' of ' + Object.keys(results.tests).length + ' tests passed';
                
                alert('Integration Test Complete!\\n\\n' + summary + '\\n\\nCheck console for detailed results.');
                logger.info('Integration Test Results:', results);
            }

            async function makeRequest(url, options = {}) {
                try {
                    const response = await fetch(url, {
                        ...options,
                        headers: { ...getHeaders(), ...(options.headers || {}) }
                    });
                    const data = await response.json();
                    return { success: response.ok, data, status: response.status };
                } catch (error) {
                    return { success: false, data: { error: error.message }, status: 0 };
                }
            }

            // v2 STUD_MODE runner (scoped and namespaced)
            (function(){
                if (!document.getElementById('v2studRunBtn')) return;
                const btn = document.getElementById('v2studRunBtn');
                const out = document.getElementById('v2studResponse');
                const show = (d, err=false) => {
                    out.style.display = 'block';
                    out.innerText = typeof d === 'string' ? d : JSON.stringify(d, null, 2);
                    out.style.borderColor = err ? '#dc3545' : '#17a2b8';
                };

                async function v2Fetch(url, opts = {}){
                    const headers = { ...getHeaders(), ...(opts.headers || {}) };
                    const res = await fetch(url, { ...opts, headers });
                    const ct = res.headers.get('content-type') || '';
                    const payload = ct.includes('application/json') ? await res.json() : await res.text();
                    return { ok: res.ok, status: res.status, payload };
                }

                async function runFlow(){
                    try{
                        show('Starting v2 STUD flow...');
                        // 1) Create assignment (include minimal rubric required by v2 DTO)
                        const create = await v2Fetch('/api/v2/assignments', { method: 'POST', body: JSON.stringify({ title: 'DEV v2 Assignment', unit_code: 'DEV100', description: 'Dev flow assignment', due_at: new Date(Date.now()+7*24*3600*1000).toISOString(), domain: 'General', rubric: { rubric_id: 'dev_rubric', criteria: [ { criterion_id: 'c1', name: 'Content', description: 'Quality and relevance of content', weight: 100, performance_descriptors: { excellent: 'Excellent demonstration of content', good: 'Good coverage', average: 'Satisfactory', needs_improvement: 'Needs more detail', poor: 'Poor or missing' } } ] } }) });
                        if(!create.ok) throw create.payload;
                        const aid = create.payload?.assignment?._id || create.payload?._id || create.payload?.assignment_id;
                        if(!aid) throw 'assignment id missing';
                        show({ step: 'created', aid, create: create.payload });

                        // 2) Submit (include required student_id)
                        const submit = await v2Fetch('/api/v2/assignments/' + aid + '/submit', { method: 'POST', body: JSON.stringify({ student_id: 'dev_student_1', student_name: 'Dev Student', final_submission: 'This is a dev submission.', chat_log: [ { role: 'user', message: 'This is a dev submission.' } ] }) });
                        if(!submit.ok) throw submit.payload;
                        const sid = submit.payload?.submission_id || submit.payload?._id || (submit.payload.result && submit.payload.result.id);
                        if(!sid) throw 'submission id missing';
                        show({ step: 'submitted', sid, submit: submit.payload });

                        // 3) Get submission
                        const getSub = await v2Fetch('/api/v2/submissions/' + sid);
                        show({ step: 'fetched', submission: getSub.payload });

                        // 4) Re-run evaluation
                        const evalRes = await v2Fetch('/api/v2/submissions/' + sid + '/evaluate', { method: 'POST' });
                        show({ step: 'evaluated', eval: evalRes.payload });

                        // 5) Re-run rc-profile
                        const rcRes = await v2Fetch('/api/v2/submissions/' + sid + '/rc-profile', { method: 'POST' });
                        show({ step: 'rc_profile', rc: rcRes.payload });

                        // 6) Update status
                        const upd = await v2Fetch('/api/v2/submissions/' + sid + '/status', { method: 'PATCH', body: JSON.stringify({ status: 'reviewed', educator_notes: 'v2stud OK' }) });
                        show({ step: 'updated', upd: upd.payload });

                    } catch (err){
                        console.error('v2stud error', err);
                        show(err, true);
                    }
                }

                btn.addEventListener('click', runFlow);
            })();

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
                    localStorage.setItem('AAIE_TOKEN', currentToken);
                    window.AAIE_TOKEN = currentToken;
                    document.getElementById('currentToken').textContent = currentToken;
                    document.getElementById('tokenDisplay').style.display = 'block';
                }

                showResponse('loginResponse', result.data, !result.success);
            }

            async function getCurrentUser() {
                const result = await makeRequest('/api/auth/me');
                showResponse('userResponse', result.data, !result.success);
            }

            // LLM Pipeline API Functions
            async function testLLMClassification() {
                const data = {
                    domain: document.getElementById('llmDomain').value,
                    prompt: document.getElementById('llmPrompt').value,
                    rubric: {
                        rubric_id: 'test_rubric',
                        criteria: []
                    },
                    submission: document.getElementById('llmSubmission').value
                };

                try {
                    const response = await fetch('http://localhost:8000/api/v1/classification', {
                    method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });

                    const result = await response.json();
                    showResponse('llmClassifyResponse', result, !response.ok);
                } catch (error) {
                    showResponse('llmClassifyResponse', { error: error.message }, true);
                }
            }

            async function testLLMConfidence() {
                const data = {
                    domain: document.getElementById('confidenceDomain').value,
                    prompt: document.getElementById('confidencePrompt').value,
                    rubric: {
                        rubric_id: 'test_rubric',
                        criteria: []
                    },
                    submission: document.getElementById('confidenceSubmission').value
                };

                try {
                    const response = await fetch('http://localhost:8000/api/v1/confidence', {
                    method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });

                    const result = await response.json();
                    showResponse('llmConfidenceResponse', result, !response.ok);
                } catch (error) {
                    showResponse('llmConfidenceResponse', { error: error.message }, true);
                }
            }

            async function testLLMRubric() {
                const data = {
                    domain: document.getElementById('rubricDomain').value,
                    prompt: document.getElementById('rubricPrompt').value,
                    rubric: {
                        rubric_id: 'test_rubric',
                        criteria: [
                            { criterion_id: 'c1', name: 'Understanding', description: 'Demonstrates understanding of key concepts' },
                            { criterion_id: 'c2', name: 'Analysis', description: 'Provides critical analysis' },
                            { criterion_id: 'c3', name: 'Writing', description: 'Clear and well-structured writing' }
                        ]
                    },
                    submission: document.getElementById('rubricSubmission').value
                };

                try {
                    const response = await fetch('http://localhost:8000/api/v1/rubric-scores', {
                    method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });

                    const result = await response.json();
                    showResponse('llmRubricResponse', result, !response.ok);
                } catch (error) {
                    showResponse('llmRubricResponse', { error: error.message }, true);
                }
            }

            async function testLLMFeedback() {
                const data = {
                    domain: document.getElementById('feedbackDomain').value,
                    prompt: document.getElementById('feedbackPrompt').value,
                    rubric: {
                        rubric_id: 'test_rubric',
                        criteria: []
                    },
                    submission: document.getElementById('feedbackSubmission').value
                };

                try {
                    const response = await fetch('http://localhost:8000/api/v1/feedback', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(data)
                    });
                    
                    const result = await response.json();
                    showResponse('llmFeedbackResponse', result, !response.ok);
                } catch (error) {
                    showResponse('llmFeedbackResponse', { error: error.message }, true);
                }
            }

            async function testLLMEvaluation() {
                const data = {
                    domain: document.getElementById('evaluateDomain').value,
                    prompt: document.getElementById('evaluatePrompt').value,
                    rubric: {
                        rubric_id: 'test_rubric',
                        criteria: [
                            { criterion_id: 'c1', name: 'Understanding', description: 'Demonstrates understanding of key concepts' },
                            { criterion_id: 'c2', name: 'Analysis', description: 'Provides critical analysis' },
                            { criterion_id: 'c3', name: 'Writing', description: 'Clear and well-structured writing' }
                        ]
                    },
                    submission: document.getElementById('evaluateSubmission').value
                };

                try {
                    const response = await fetch('http://localhost:8000/api/v1/evaluate', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(data)
                    });
                    
                    const result = await response.json();
                    showResponse('llmEvaluateResponse', result, !response.ok);
                } catch (error) {
                    showResponse('llmEvaluateResponse', { error: error.message }, true);
                }
            }

            // PDF Submission and Rubric Evaluation Functions
            async function testPDFSubmission() {
                const assignmentId = document.getElementById('pdfAssignmentId').value;
                const studentId = document.getElementById('pdfStudentId').value;
                const studentName = document.getElementById('pdfStudentName').value;
                const fileInput = document.getElementById('pdfFile');

                if (!assignmentId) {
                    showResponse('pdfSubmissionResponse', { error: 'Assignment ID is required' }, true);
                    return;
                }

                if (!fileInput.files[0]) {
                    showResponse('pdfSubmissionResponse', { error: 'PDF file is required' }, true);
                    return;
                }

                const formData = new FormData();
                formData.append('pdf', fileInput.files[0]);
                formData.append('assignmentId', assignmentId);
                formData.append('student_id', studentId);
                formData.append('student_name', studentName);

                try {
                    const response = await fetch('/api/pdf-submission/submit', {
                        method: 'POST',
                        body: formData
                    });
                    
                    const result = await response.json();
                    showResponse('pdfSubmissionResponse', result, !response.ok);
                } catch (error) {
                    showResponse('pdfSubmissionResponse', { error: error.message }, true);
                }
            }

            async function testRubricEvaluation() {
                const data = {
                    submission: document.getElementById('textSubmission').value,
                    domain: document.getElementById('textDomain').value,
                    student_id: document.getElementById('textStudentId').value
                };

                try {
                    const response = await fetch('/api/rubric-evaluation/evaluate', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(data)
                    });
                    
                    const result = await response.json();
                    showResponse('rubricEvaluationResponse', result, !response.ok);
                } catch (error) {
                    showResponse('rubricEvaluationResponse', { error: error.message }, true);
                }
            }

            async function testBackendLLM() {
                const data = {
                    content: document.getElementById('backendSubmission').value,
                    domain: document.getElementById('backendDomain').value,
                    prompt: document.getElementById('backendPrompt').value
                };

                try {
                    const response = await fetch('/llm/classify', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(data)
                    });
                    
                    const result = await response.json();
                    showResponse('backendLLMResponse', result, !response.ok);
                } catch (error) {
                    showResponse('backendLLMResponse', { error: error.message }, true);
                }
            }

            async function createTestAssignment() {
                const data = {
                    title: document.getElementById('testAssignmentTitle').value,
                    description: document.getElementById('testAssignmentDescription').value,
                    due_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
                    unit_code: document.getElementById('testAssignmentUnitCode').value
                };

                const result = await makeRequest('/api/assignments', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });

                if (result.success && result.data._id) {
                    // Auto-fill the assignment ID in the PDF submission form
                    document.getElementById('pdfAssignmentId').value = result.data._id;
                    document.getElementById('submitAssignmentId').value = result.data._id;
                    
                    showResponse('testAssignmentResponse', {
                        success: true,
                        message: 'Test assignment created successfully!',
                        assignment_id: result.data._id,
                        note: 'Assignment ID has been auto-filled in the PDF submission forms below.'
                    }, false);
                } else {
                    showResponse('testAssignmentResponse', result.data, !result.success);
                }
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
                    content: document.getElementById('submitContent').value,
                    domain: document.getElementById('submitDomain') ? document.getElementById('submitDomain').value : 'accounting'
                };

                const result = await makeRequest('/api/assignments/' + assignmentId + '/submit', {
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

                const result = await makeRequest('/api/submissions/' + submissionId);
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

                const result = await makeRequest('/api/submissions/' + submissionId + '/status', {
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

                const result = await makeRequest('/api/assignments/' + assignmentId, {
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

                const result = await makeRequest('/api/assignments/' + assignmentId, {
                    method: 'DELETE'
                });

                showResponse('deleteAssignmentResponse', result.data, !result.success);
            }

            async function updateAssignmentV2() {
                const assignmentId = document.getElementById('v2_assignment_id_update').value;
                if (!assignmentId) {
                    showResponse('updateAssignmentV2Response', { error: 'Please enter an assignment ID' }, true);
                    return;
                }

                const data = {};
                const title = document.getElementById('v2_title').value;
                const unitCode = document.getElementById('v2_unit_code').value;
                const dueAt = document.getElementById('v2_due_at').value;
                const description = document.getElementById('v2_assignment_description').value;

                if (title) data.title = title;
                if (unitCode) data.unit_code = unitCode;
                if (dueAt) data.due_at = dueAt;
                if (description) data.assignment_description = description;

                if (Object.keys(data).length === 0) {
                    showResponse('updateAssignmentV2Response', { error: 'Please provide at least one field to update' }, true);
                    return;
                }

                try {
                    const response = await fetch('/api/v2/assignments/' + assignmentId, {
                        method: 'PUT',
                        headers: authHeaders(),
                        body: JSON.stringify(data)
                    });
                    const result = await response.json();
                    const pre = document.getElementById('updateAssignmentV2Response');
                    if (pre) {
                        pre.style.display = 'block';
                        pre.innerHTML = response.status + '\n' + JSON.stringify(result, null, 2);
                        pre.className = 'response ' + (response.ok ? 'success' : 'error');
                    }
                } catch (error) {
                    showResponse('updateAssignmentV2Response', { error: error.message }, true);
                }
            }

            async function deleteAssignmentV2() {
                const assignmentId = document.getElementById('v2_assignment_id_delete').value;
                if (!assignmentId) {
                    showResponse('deleteAssignmentV2Response', { error: 'Please enter an assignment ID' }, true);
                    return;
                }

                try {
                    const response = await fetch('/api/v2/assignments/' + assignmentId, {
                        method: 'DELETE',
                        headers: authHeaders()
                    });
                    let result;
                    const contentType = response.headers.get('content-type');
                    if (contentType && contentType.includes('application/json')) {
                        result = await response.json();
                    } else {
                        result = { status: response.status, statusText: response.statusText };
                    }
                    const pre = document.getElementById('deleteAssignmentV2Response');
                    if (pre) {
                        pre.style.display = 'block';
                        pre.innerHTML = response.status + '\n' + JSON.stringify(result, null, 2);
                        pre.className = 'response ' + (response.ok ? 'success' : 'error');
                    }
                } catch (error) {
                    showResponse('deleteAssignmentV2Response', { error: error.message }, true);
                }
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

                const result = await makeRequest('/api/submissions/' + submissionId, {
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

                const result = await makeRequest('/api/submissions/' + submissionId, {
                    method: 'DELETE'
                });

                showResponse('deleteSubmissionResponse', result.data, !result.success);
            }

            // v2 Submission API helpers
            async function listV2Submissions() {
                const result = await makeRequest('/api/v2/submissions');
                showResponse('listV2SubmissionsResponse', result.data, !result.success);
            }

            async function getV2Submission() {
                const submissionId = document.getElementById('getV2SubmissionId').value;
                if (!submissionId) {
                    showResponse('getV2SubmissionResponse', { error: 'Please enter a submission ID' }, true);
                    return;
                }

                const result = await makeRequest('/api/v2/submissions/' + submissionId);
                showResponse('getV2SubmissionResponse', result.data, !result.success);
            }

            async function getV2SubmissionStatus() {
                const submissionId = document.getElementById('getV2StatusId').value;
                if (!submissionId) {
                    showResponse('getV2StatusResponse', { error: 'Please enter a submission ID' }, true);
                    return;
                }

                const result = await makeRequest('/api/v2/submissions/' + submissionId + '/status');
                showResponse('getV2StatusResponse', result.data, !result.success);
            }

            async function updateV2SubmissionStatus() {
                const submissionId = document.getElementById('updateV2StatusId').value;
                if (!submissionId) {
                    showResponse('updateV2StatusResponse', { error: 'Please enter a submission ID' }, true);
                    return;
                }

                const data = { status: document.getElementById('updateV2Status').value };
                const notes = document.getElementById('updateV2EducatorNotes').value;
                if (notes) data['educator_notes'] = notes;

                const result = await makeRequest('/api/v2/submissions/' + submissionId + '/status', {
                    method: 'PATCH',
                    body: JSON.stringify(data)
                });
                showResponse('updateV2StatusResponse', result.data, !result.success);
            }

            async function deleteV2Submission() {
                const submissionId = document.getElementById('deleteV2SubmissionId').value;
                if (!submissionId) {
                    showResponse('deleteV2SubmissionResponse', { error: 'Please enter a submission ID' }, true);
                    return;
                }

                const result = await makeRequest('/api/v2/submissions/' + submissionId, { method: 'DELETE' });
                showResponse('deleteV2SubmissionResponse', result.data, !result.success);
            }
                
            // v2 interactive submit to assignment
            async function submitV2Assignment() {
                const aid = document.getElementById('v2SubmitAssignmentId').value;
                const studentId = document.getElementById('v2SubmitStudentId').value;
                const studentName = document.getElementById('v2SubmitStudentName').value;
                const finalSubmission = document.getElementById('v2SubmitFinalSubmission').value;
                const chatLogRaw = document.getElementById('v2SubmitChatLog').value.trim();

                if (!aid) {
                    showResponse('submitV2Response', { error: 'Assignment ID is required' }, true);
                    return;
                }

                const payload = { student_id: studentId, student_name: studentName, final_submission: finalSubmission };
                if (chatLogRaw) {
                    try {
                        const parsed = JSON.parse(chatLogRaw);
                        if (Array.isArray(parsed) && parsed.length > 0) payload.chat_log = parsed;
                    } catch (err) {
                        showResponse('submitV2Response', { error: 'Invalid chat_log JSON' }, true);
                        return;
                    }
                }

                try {
                    const res = await fetch('/api/v2/assignments/' + encodeURIComponent(aid) + '/submit', {
                        method: 'POST',
                        headers: getHeaders(),
                        body: JSON.stringify(payload)
                    });
                    const data = await (res.headers.get('content-type') || '').includes('application/json') ? await res.json() : await res.text();
                    showResponse('submitV2Response', { status: res.status, ok: res.ok, data });
                } catch (err) {
                    showResponse('submitV2Response', { error: String(err) }, true);
                }
            }

            // v2 manually re-run evaluation for a submission
            async function reRunEvaluation() {
                const sid = document.getElementById('evalV2SubmissionId').value;
                if (!sid) {
                    showResponse('evaluateV2Response', { error: 'Submission ID is required' }, true);
                    return;
                }

                try {
                    const res = await fetch('/api/v2/submissions/' + encodeURIComponent(sid) + '/evaluate', {
                        method: 'POST',
                        headers: getHeaders()
                    });
                    const data = await (res.headers.get('content-type') || '').includes('application/json') ? await res.json() : await res.text();
                    showResponse('evaluateV2Response', { status: res.status, ok: res.ok, data });
                } catch (err) {
                    showResponse('evaluateV2Response', { error: String(err) }, true);
                }
            }

            // v2 manually re-run RC Profile for a submission
            async function reRunRcProfile() {
                const sid = document.getElementById('rcProfileV2SubmissionId').value;
                if (!sid) {
                    showResponse('rcProfileV2Response', { error: 'Submission ID is required' }, true);
                    return;
                }

                try {
                    const res = await fetch('/api/v2/submissions/' + encodeURIComponent(sid) + '/rc-profile', {
                        method: 'POST',
                        headers: getHeaders()
                    });
                    const data = await (res.headers.get('content-type') || '').includes('application/json') ? await res.json() : await res.text();
                    showResponse('rcProfileV2Response', { status: res.status, ok: res.ok, data });
                } catch (err) {
                    showResponse('rcProfileV2Response', { error: String(err) }, true);
            // Assignment API v2 - PDF Pre-processing
            async function testV2ParsePdf() {
                const fileInput = document.getElementById('v2ParsePdfFile');

                if (!fileInput.files[0]) {
                    showResponse('v2ParsePdfResponse', {
                        status: 'CLIENT_VALIDATION',
                        error: 'PDF file is required (client-side validation - no request sent)'
                    }, true);
                    return;
                }

                const formData = new FormData();
                formData.append('pdf', fileInput.files[0]);

                try {
                    const response = await fetch('/api/v2/utils/parse-pdf', {
                        method: 'POST',
                        body: formData
                    });

                    const result = await response.json();
                    // Add status code to the response
                    const responseWithStatus = {
                        status: response.status,
                        statusText: response.statusText,
                        ...result
                    };
                    showResponse('v2ParsePdfResponse', responseWithStatus, !response.ok);
                } catch (error) {
                    showResponse('v2ParsePdfResponse', {
                        status: 'NETWORK_ERROR',
                        error: error.message
                    }, true);
                }
            }
        </script>
    </body>
    </html>
  `);
});

// LLM APIs (Mock/Dummy)
app.post('/llm/classify', async (req: Request, res: Response) => {
  try {
    const { student_submission, domain } = req.body;
    const classification = await aiService.classifySubmission(student_submission || '', domain || 'accounting');
    res.json({
      classification: classification.classification,
      confidence: classification.confidence
    });
  } catch {
    res.status(500).json({ error: 'Classification failed' });
  }
});

app.post('/llm/rubric-score', async (req: Request, res: Response) => {
  try {
    const { student_submission, domain } = req.body;
    const evaluation = await aiService.evaluateSubmission(student_submission || '', domain || 'accounting');
    
    res.json({
      content_quality: evaluation.rubric_scores?.content_quality || 3,
      authenticity: evaluation.rubric_scores?.authenticity || 3,
      writing_style: evaluation.rubric_scores?.writing_style || 3
    });
  } catch {
    res.status(500).json({ error: 'Rubric scoring failed' });
  }
});

app.post('/llm/generate-feedback', async (req: Request, res: Response) => {
  try {
    const { student_submission, domain } = req.body;
    const evaluation = await aiService.evaluateSubmission(student_submission || '', domain || 'accounting');
    res.json({ llm_feedback: evaluation.ai_feedback });
  } catch {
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
    const userId = String((user as unknown as { _id?: unknown })._id ?? '');
    tokens.set(token, { userId, role: user.role, email: user.email });
    
    res.status(201).json({
      token,
      role: user.role,
      user: {
        id: String((user as unknown as { _id?: unknown })._id ?? ''),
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
    logger.error('Registration error:', error);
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
    const userId = String((user as unknown as { _id?: unknown })._id ?? '');
    tokens.set(token, { userId, role: user.role, email: user.email });
    
    res.json({
      token,
      role: user.role,
      user: {
        id: userId,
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
    logger.error('Login error:', error);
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
    logger.error('Get user error:', error);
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
    logger.error('Upload profile image error:', error);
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
    const updateData: Record<string, unknown> = {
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
    logger.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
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
    logger.error('Get users error:', error);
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
    logger.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

app.put('/api/users/:id', authMiddleware, adminMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, email, role, institution } = req.body;
    
    const updateData: Record<string, unknown> = {};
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
    logger.error('Update user error:', error);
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
    logger.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// Load versioned routers and mount them. We prefer dynamic import so v2 can be optional.
const apiVersion = (process.env.API_VERSION || 'v1').toLowerCase();

// Import v1 router and optionally v2. Mount both under /api/v1 and /api/v2,
// then mount /api to the selected default version.
// Use dynamic imports inside startup to allow async handling.

// Start server after DB connection and dynamic imports
connectDb().then(async (): Promise<void> => {
  const v1Module = await import('./routes/v1/index.js');
  const v1Router = v1Module.default;
  const initializePdfModels = v1Module.initializePdfModels || ((): void => {});

  let v2Router: express.Router | null = null;
  try {
    const v2Module = await import('./routes/v2/index.js');
    v2Router = v2Module.default || null;
  } catch (err) {
    logger.info('No v2 routes available, continuing with v1 only', err);
  }

  // Initialize any models required by v1 routes (pdf submission expects models to be registered)
  try {
    initializePdfModels();
  } catch (err) {
    logger.warn('initializePdfModels threw an error or is not present:', err);
  }

  // Mount versioned routers
  app.use('/api/v1', v1Router);
  if (v2Router) app.use('/api/v2', v2Router);

  // Mount the default /api to the configured API_VERSION
  if (apiVersion === 'v2' && v2Router) {
    app.use('/api', v2Router);
    logger.info('Mounted /api -> v2');
  } else {
    app.use('/api', v1Router);
    if (apiVersion === 'v2' && !v2Router) {
      logger.warn("API_VERSION=v2 configured but v2 routes are missing; falling back to v1");
    }
    logger.info('Mounted /api -> v1');
  }

  const dbType = process.env.USE_IN_MEMORY_DB === 'true' ? 'IN-MEMORY' : 'PERSISTENT';
  const port = process.env.PORT || 4000;
  app.listen(port, () => {
    // Log STUD_MODE if both STUD_MODE and API_VERSION=v2 are set and we're in development
    if (String(process.env.STUD_MODE || 'false') === 'true' && String(process.env.API_VERSION || '') === 'v2' && String(process.env.NODE_ENV || '') === 'development') {
        logger.info('STUD_MODE is ENABLED and API_VERSION=v2 (development mode) for serving deterministic v2 stubs for development/testing');
    }
    logger.info(`AAIE API listening on http://localhost:${port}`);
    logger.info(`Database: ${dbType} MongoDB`);
    logger.info('LLM APIs: REAL Gemini API integration');
    logger.info(`LLM Pipeline: ${LLM_PIPELINE_URL}`);
    logger.info('Other APIs: Production ready');
    logger.info('Interactive API testing available at: http://localhost:4000');
  });
}).catch((err) => {
  logger.error('Failed to start server', err);
  process.exit(1);
});