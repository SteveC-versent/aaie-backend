# PDF Pre-processing API v2

## Overview

The PDF pre-processing endpoint (`POST /v2/utils/parse-pdf`) allows users to upload a PDF file and extract its text content without persisting it to the database. This is useful for the frontend to populate a text area with the extracted content before final submission.

## Endpoint

```
POST /api/v2/utils/parse-pdf
```

## Request

### Content-Type
```
multipart/form-data
```

### Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `pdf` | File | Yes | PDF file to parse (max 10MB) |

### Validation Rules

- **File required**: A PDF file must be provided in the `pdf` field
- **MIME type**: Only `application/pdf` files are accepted
- **File size**: Maximum file size is 10MB (configured in PDFProcessingService)

## Response

### Success Response (200 OK)

```json
{
  "success": true,
  "final_submission": "Extracted text content from the PDF file...",
  "metadata": {
    "filename": "submission.pdf",
    "file_size": 245678,
    "text_length": 3456
  }
}
```

### Error Responses

#### 422 Unprocessable Entity - No File Provided

```json
{
  "error": "Validation failed",
  "details": {
    "file": "PDF file is required"
  }
}
```

#### 422 Unprocessable Entity - Invalid MIME Type

```json
{
  "error": "Validation failed",
  "details": {
    "file": "Only PDF files are allowed"
  }
}
```

#### 422 Unprocessable Entity - Parsing Failed

```json
{
  "error": "PDF parsing failed",
  "details": {
    "message": "Unable to extract text from PDF",
    "filename": "submission.pdf"
  }
}
```

#### 500 Internal Server Error

```json
{
  "error": "Internal server error",
  "details": {
    "message": "Failed to process PDF file"
  }
}
```

## Usage Examples

### cURL

```bash
curl -X POST http://localhost:4000/api/v2/utils/parse-pdf \
  -F "pdf=@/path/to/submission.pdf"
```

### JavaScript (Fetch API)

```javascript
const formData = new FormData();
formData.append('pdf', pdfFile); // pdfFile is a File object from input

const response = await fetch('/api/v2/utils/parse-pdf', {
  method: 'POST',
  body: formData
});

const result = await response.json();
if (result.success) {
  console.log('Extracted text:', result.final_submission);
  console.log('Metadata:', result.metadata);
}
```

### React Example

```tsx
const handlePdfUpload = async (file: File) => {
  const formData = new FormData();
  formData.append('pdf', file);

  try {
    const response = await fetch('/api/v2/utils/parse-pdf', {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.details?.message || error.error);
    }

    const data = await response.json();

    // Populate text area with extracted content
    setFinalSubmission(data.final_submission);

    // Show metadata to user
    console.log(`Processed ${data.metadata.filename} (${data.metadata.file_size} bytes)`);
  } catch (error) {
    console.error('PDF parsing failed:', error);
  }
};
```

## Technical Details

### Implementation

The endpoint is implemented in:
- **Controller**: `src/controllers/v2/parse-pdf-controller.ts`
- **Route**: `src/routes/v2/utils.ts`
- **Service**: `src/services/pdf-processing-service.ts` (shared with v1)

### PDF Processing

The endpoint uses the `PDFProcessingService` which:
1. Accepts the uploaded PDF file via multer middleware
2. Validates the file type and size
3. Extracts text using the `pdf2json` library
4. Cleans and formats the extracted text
5. **Immediately deletes** the uploaded file after processing
6. Returns the extracted text without any database persistence

### Key Features

- **No database persistence**: Files are not saved permanently
- **Immediate cleanup**: Uploaded files are deleted after text extraction
- **Fallback handling**: If text extraction fails, returns informative metadata
- **Timeout protection**: PDF parsing has a 10-second timeout
- **Error recovery**: Graceful error handling with helpful error messages

### Security Considerations

1. **File size limits**: Maximum 10MB per upload
2. **MIME type validation**: Only PDF files accepted
3. **Temporary storage**: Files stored temporarily in `uploads/submissions/`
4. **Automatic cleanup**: Files are deleted immediately after processing
5. **No authentication required**: Endpoint is public (consider adding auth if needed)

## Testing

### Interactive Testing Page

Visit `http://localhost:4000` and navigate to the "Assignment API v2" section to test the endpoint using the web interface.

### Manual Testing

1. Create a sample PDF file
2. Use the interactive testing page or cURL to upload it
3. Verify the extracted text is returned correctly
4. Check that the file is not persisted in the uploads directory

### Automated Testing

```typescript
describe('POST /v2/utils/parse-pdf', () => {
  it('should extract text from valid PDF', async () => {
    const response = await request(app)
      .post('/api/v2/utils/parse-pdf')
      .attach('pdf', 'path/to/test.pdf');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.final_submission).toBeDefined();
    expect(response.body.metadata).toBeDefined();
  });

  it('should return 422 for non-PDF files', async () => {
    const response = await request(app)
      .post('/api/v2/utils/parse-pdf')
      .attach('pdf', 'path/to/document.txt');

    expect(response.status).toBe(422);
    expect(response.body.error).toBe('Validation failed');
  });

  it('should return 422 when no file is provided', async () => {
    const response = await request(app)
      .post('/api/v2/utils/parse-pdf');

    expect(response.status).toBe(422);
  });
});
```

## Integration with Frontend

### Workflow

1. User selects a PDF file in the frontend
2. Frontend calls `POST /v2/utils/parse-pdf` with the file
3. Backend extracts text and returns it immediately
4. Frontend populates the submission text area with extracted content
5. User can review and edit the text before final submission
6. User submits via the standard assignment submission endpoint

### Benefits

- **User preview**: Students can see extracted text before submitting
- **Edit capability**: Users can correct any OCR or extraction errors
- **No wasted processing**: Only parse PDF once, when user uploads it
- **Clean separation**: PDF parsing is separate from submission logic

## Configuration

The PDF processing configuration is defined in `PDFProcessingService`:

```typescript
{
  uploadDir: 'uploads/submissions',
  maxFileSize: 10 * 1024 * 1024, // 10MB
  timeout: 10000, // 10 seconds
  allowedMimeTypes: ['application/pdf']
}
```

To modify these settings, edit `src/services/pdf-processing-service.ts`.

## Troubleshooting

### Issue: "PDF parsing timeout"

**Cause**: PDF file is too large or corrupted
**Solution**: Reduce file size or use a different PDF

### Issue: "No text extracted"

**Cause**: PDF contains only images or scanned content
**Solution**: Use OCR preprocessing or inform user about text-based PDFs

### Issue: "Only PDF files are allowed"

**Cause**: File MIME type is not `application/pdf`
**Solution**: Ensure the file is a valid PDF with correct MIME type

### Issue: File persists in uploads directory

**Cause**: Cleanup failed due to error
**Solution**: Check logs and manually clean up orphaned files

## Future Enhancements

- Add OCR support for scanned PDFs
- Support for other document formats (DOCX, TXT)
- Progress reporting for large files
- Batch PDF processing
- Preview/thumbnail generation
- Text quality assessment

## Changelog

### v2.0.0 (2026-01-12)
- Initial implementation of PDF pre-processing endpoint
- No database persistence
- Immediate file cleanup after processing
- Comprehensive error handling with 422 validation errors
