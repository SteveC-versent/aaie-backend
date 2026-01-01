// Test script for LLM Pipeline Integration
// Run this to verify the integration is working
// Add below eslint-env node so that ESLint recognizes Node globals

/* eslint-env node */

/* eslint no-undef: "off" */

import fetch from 'node-fetch';

const LLM_PIPELINE_URL = process.env.LLM_PIPELINE_URL || 'http://localhost:8000';

async function testLLMPipeline() {
  console.log(' Testing LLM Pipeline Integration...\n');

  // Test data
  const testRequest = {
    domain: "Accounting",
    prompt: "Analyze the impact of blockchain technology on financial reporting",
    rubric: {
      rubric_id: "rub_accounting_001",
      criteria: [
        {
          criterion_id: "c1",
          name: "Understanding",
          description: "Demonstrates understanding of key concepts"
        },
        {
          criterion_id: "c2", 
          name: "Analysis",
          description: "Provides critical analysis and evaluation"
        }
      ]
    },
    submission: "Blockchain technology has the potential to revolutionize financial reporting by providing immutable records and real-time verification. This technology can enhance transparency and reduce fraud in financial statements. However, there are challenges related to scalability and regulatory compliance that need to be addressed.",
    actual_label: "Human"
  };

  const endpoints = [
    { name: 'Classification', path: '/api/v1/classification' },
    { name: 'Confidence', path: '/api/v1/confidence' },
    { name: 'Rubric Scores', path: '/api/v1/rubric-scores' },
    { name: 'Feedback', path: '/api/v1/feedback' },
    { name: 'Comprehensive Evaluation', path: '/api/v1/evaluate' }
  ];

  for (const endpoint of endpoints) {
    try {
      console.log(` Testing ${endpoint.name}...`);
      
      const response = await fetch(`${LLM_PIPELINE_URL}${endpoint.path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testRequest)
      });

      if (response.ok) {
        const data = await response.json();
        console.log(` ${endpoint.name}: SUCCESS`);
        console.log(`   Response:`, JSON.stringify(data, null, 2));
      } else {
        console.log(` ${endpoint.name}: FAILED (${response.status})`);
        console.log(`   Error:`, await response.text());
      }
    } catch (error) {
      console.log(` ${endpoint.name}: ERROR`);
      console.log(`   Error:`, error.message);
    }
    
    console.log('');
  }

  // Test health check
  try {
    console.log(' Testing Health Check...');
    const response = await fetch(`${LLM_PIPELINE_URL}/docs`);
    if (response.ok) {
      console.log(' LLM Pipeline is healthy and accessible');
    } else {
      console.log(' LLM Pipeline health check failed');
    }
  } catch (error) {
    console.log(' LLM Pipeline is not accessible:', error.message);
  }
}

// Test AAIE Backend Integration
async function testAAIEBackendIntegration() {
  console.log('\n Testing AAIE Backend Integration...\n');
  
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:3001';
  
  try {
    // Test if backend is running
    const response = await fetch(`${backendUrl}/api/health`);
    if (response.ok) {
      console.log(' AAIE Backend is running');
      
      // Test LLM evaluation endpoint
      const testSubmission = {
        content: "This is a test submission to verify LLM integration",
        domain: "General",
        prompt: "Evaluate this submission"
      };
      
      const evalResponse = await fetch(`${backendUrl}/api/llm/evaluate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testSubmission)
      });
      
      if (evalResponse.ok) {
        const evalData = await evalResponse.json();
        console.log(' LLM Evaluation endpoint working');
        console.log('   Response:', JSON.stringify(evalData, null, 2));
      } else {
        console.log(' LLM Evaluation endpoint failed:', evalResponse.status);
      }
    } else {
      console.log(' AAIE Backend is not accessible');
    }
  } catch (error) {
    console.log(' AAIE Backend integration test failed:', error.message);
  }
}

// Run tests
async function runTests() {
  await testLLMPipeline();
  await testAAIEBackendIntegration();
  
  console.log('\n Integration testing completed!');
  console.log('\nNext steps:');
  console.log('1. Set up your Gemini API key in the LLM pipeline .env file');
  console.log('2. Update MOCK=0 in the .env file to use real LLM calls');
  console.log('3. Test with real submissions through the AAIE frontend');
}

runTests().catch(console.error);
