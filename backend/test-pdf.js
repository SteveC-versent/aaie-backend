// Add below eslint-env node so that ESLint recognizes Node globals

/* eslint-env node */

/* eslint no-undef: "off" */

const fs = require('fs');
// const path = require('path');  // This var is not used in this script, so commented out for reference only

async function testPDFParsing() {
  try {
    const pdfParse = require('pdf-parse');
    const filePath = './uploads/submissions/submission-1757150021091-576769736.pdf';
    
    console.log('Reading PDF file:', filePath);
    const dataBuffer = fs.readFileSync(filePath);
    console.log('File size:', dataBuffer.length, 'bytes');
    
    console.log('Parsing PDF...');
    const data = await pdfParse(dataBuffer);
    
    console.log('PDF parsed successfully!');
    console.log('Number of pages:', data.numpages);
    console.log('Text length:', data.text.length);
    console.log('First 500 characters:');
    console.log('---');
    console.log(data.text.substring(0, 500));
    console.log('---');
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testPDFParsing();
