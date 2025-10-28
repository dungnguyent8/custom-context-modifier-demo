import { searchDocuments } from '../../../../lib/documentProcessor.js';

export async function POST(request) {
  try {
    const { query, userId = 'default', limit = 5 } = await request.json();

    if (!query || typeof query !== 'string') {
      return Response.json(
        { success: false, error: 'Query is required' },
        { status: 400 }
      );
    }

    if (query.length < 3) {
      return Response.json(
        { success: false, error: 'Query must be at least 3 characters long' },
        { status: 400 }
      );
    }

    const results = await searchDocuments(userId, query, limit);

    return Response.json({
      success: true,
      query,
      results,
      count: results.length
    }, { status: 200 });

  } catch (error) {
    console.error('Document search error:', error);
    return Response.json(
      { success: false, error: 'Failed to search documents' },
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