import { uploadDocument } from '../../../../lib/documentProcessor.js';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const userId = formData.get('userId') || 'default';

    if (!file) {
      return Response.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }

    // Get file details
    const fileName = file.name;
    const mimeType = file.type;
    const fileContent = await file.arrayBuffer();

    // Process document
    const result = await uploadDocument(userId, fileName, Buffer.from(fileContent), mimeType);

    if (result.success) {
      return Response.json(result, { status: 200 });
    } else {
      return Response.json(
        { success: false, error: result.error },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('Document upload error:', error);
    return Response.json(
      { success: false, error: 'Failed to upload document' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return Response.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}