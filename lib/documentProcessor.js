/**
 * Document Processing Utilities
 * Simple document upload, extraction, and chunking system
 */

import { writeFile, readFile, mkdir, stat } from 'fs/promises';
import { join, extname } from 'path';
import { existsSync } from 'fs';

const DOCUMENTS_DIR = join(process.cwd(), 'data', 'documents');
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const CHUNK_SIZE = 1000; // characters per chunk
const CHUNK_OVERLAP = 100; // characters overlap between chunks

class DocumentProcessor {
  constructor() {
    this.ensureDocumentsDir();
  }

  async ensureDocumentsDir() {
    try {
      if (!existsSync(DOCUMENTS_DIR)) {
        await mkdir(DOCUMENTS_DIR, { recursive: true });
      }
    } catch (error) {
      console.error('Failed to create documents directory:', error);
    }
  }

  async uploadDocument(userId, fileName, fileContent, mimeType) {
    try {
      // Validate file size
      if (fileContent.length > MAX_FILE_SIZE) {
        throw new Error('File too large. Maximum size is 10MB.');
      }

      // Validate file type
      const allowedTypes = [
        'text/plain',
        'text/markdown',
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/html'
      ];

      if (!allowedTypes.includes(mimeType)) {
        throw new Error('Unsupported file type. Please use txt, md, pdf, docx, or html files.');
      }

      // Generate unique filename
      const timestamp = Date.now();
      const extension = extname(fileName);
      const uniqueFileName = `${userId}_${timestamp}${extension}`;
      const filePath = join(DOCUMENTS_DIR, uniqueFileName);

      // Save file
      await writeFile(filePath, fileContent, 'binary');

      // Extract text content
      const textContent = await this.extractText(filePath, mimeType, fileContent);

      // Chunk the content
      const chunks = this.chunkText(textContent);

      // Save metadata
      const metadata = {
        id: uniqueFileName,
        userId,
        originalName: fileName,
        mimeType,
        size: fileContent.length,
        uploadDate: new Date().toISOString(),
        chunksCount: chunks.length,
        textLength: textContent.length,
        keywords: this.extractKeywords(textContent)
      };

      const metadataPath = join(DOCUMENTS_DIR, `${uniqueFileName}.meta.json`);
      await writeFile(metadataPath, JSON.stringify(metadata, null, 2));

      // Save chunks
      for (let i = 0; i < chunks.length; i++) {
        const chunkData = {
          documentId: uniqueFileName,
          chunkIndex: i,
          content: chunks[i],
          metadata: {
            chunkSize: chunks[i].length,
            startPosition: i * (CHUNK_SIZE - CHUNK_OVERLAP),
            endPosition: Math.min((i + 1) * (CHUNK_SIZE - CHUNK_OVERLAP) + CHUNK_OVERLAP, textContent.length)
          }
        };

        const chunkPath = join(DOCUMENTS_DIR, `${uniqueFileName}_chunk_${i}.json`);
        await writeFile(chunkPath, JSON.stringify(chunkData, null, 2));
      }

      return {
        success: true,
        documentId: uniqueFileName,
        chunksCount: chunks.length,
        textLength: textContent.length,
        keywords: metadata.keywords
      };

    } catch (error) {
      console.error('Failed to upload document:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async extractText(filePath, mimeType, fileContent) {
    try {
      switch (mimeType) {
        case 'text/plain':
        case 'text/markdown':
        case 'text/html':
          return fileContent.toString('utf-8');

        case 'application/pdf':
          return await this.extractPDFText(filePath, fileContent);

        case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
          return await this.extractDocxText(filePath, fileContent);

        default:
          throw new Error('Unsupported file type for text extraction');
      }
    } catch (error) {
      console.error('Failed to extract text:', error);
      throw new Error('Failed to extract text from document');
    }
  }

  async extractPDFText(filePath, fileContent) {
    // For now, return placeholder - would need pdf-parse library
    console.log('PDF extraction not implemented yet, returning placeholder');
    return '[PDF content extraction would be implemented here. Please install pdf-parse library for full functionality.]';
  }

  async extractDocxText(filePath, fileContent) {
    // For now, return placeholder - would need mammoth library
    console.log('DOCX extraction not implemented yet, returning placeholder');
    return '[DOCX content extraction would be implemented here. Please install mammoth library for full functionality.]';
  }

  chunkText(text, chunkSize = CHUNK_SIZE, overlap = CHUNK_OVERLAP) {
    const chunks = [];

    for (let i = 0; i < text.length; i += chunkSize - overlap) {
      let chunk = text.substring(i, i + chunkSize);

      // Try to break at sentence boundaries
      if (i + chunkSize < text.length) {
        const lastSentenceEnd = Math.max(
          chunk.lastIndexOf('. '),
          chunk.lastIndexOf('! '),
          chunk.lastIndexOf('? '),
          chunk.lastIndexOf('\n\n')
        );

        if (lastSentenceEnd > chunkSize * 0.7) {
          chunk = chunk.substring(0, lastSentenceEnd + 2);
        }
      }

      chunks.push(chunk.trim());

      if (i + chunkSize >= text.length) break;
    }

    return chunks.filter(chunk => chunk.length > 0);
  }

  extractKeywords(text) {
    // Simple keyword extraction
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3);

    const wordFrequency = {};
    words.forEach(word => {
      wordFrequency[word] = (wordFrequency[word] || 0) + 1;
    });

    return Object.entries(wordFrequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([word]) => word);
  }

  async searchDocuments(userId, query, limit = 5) {
    try {
      const relevantChunks = [];

      // Get all document metadata for user
      const userDocuments = await this.getUserDocuments(userId);

      for (const doc of userDocuments) {
        // Search through chunks of each document
        const docChunks = await this.getDocumentChunks(doc.id);

        for (const chunk of docChunks) {
          const relevanceScore = this.calculateRelevance(chunk.content, query);

          if (relevanceScore > 0.1) { // Minimum relevance threshold
            relevantChunks.push({
              ...chunk,
              documentName: doc.originalName,
              uploadDate: doc.uploadDate,
              relevanceScore
            });
          }
        }
      }

      // Sort by relevance and return top results
      return relevantChunks
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
        .slice(0, limit);

    } catch (error) {
      console.error('Failed to search documents:', error);
      return [];
    }
  }

  async getUserDocuments(userId) {
    try {
      const documents = [];

      // This is simplified - in production, you'd have a proper index
      // For now, we'll scan the directory for user's files
      // Note: This is not efficient for large numbers of files

      return documents; // Placeholder
    } catch (error) {
      console.error('Failed to get user documents:', error);
      return [];
    }
  }

  async getDocumentChunks(documentId) {
    try {
      const chunks = [];

      // Read chunk files for this document
      // This is simplified - in production, you'd use a database

      return chunks; // Placeholder
    } catch (error) {
      console.error('Failed to get document chunks:', error);
      return [];
    }
  }

  calculateRelevance(content, query) {
    const contentWords = content.toLowerCase().split(/\s+/);
    const queryWords = query.toLowerCase().split(/\s+/);

    let matchCount = 0;
    queryWords.forEach(queryWord => {
      if (contentWords.includes(queryWord)) {
        matchCount++;
      }
    });

    return matchCount / queryWords.length;
  }

  async deleteDocument(userId, documentId) {
    try {
      // Implement document deletion
      // Remove chunks, metadata, and original file
      return true;
    } catch (error) {
      console.error('Failed to delete document:', error);
      return false;
    }
  }
}

// Singleton instance
const documentProcessor = new DocumentProcessor();

// Export convenience functions
export async function uploadDocument(userId, fileName, fileContent, mimeType) {
  return await documentProcessor.uploadDocument(userId, fileName, fileContent, mimeType);
}

export async function searchDocuments(userId, query, limit = 5) {
  return await documentProcessor.searchDocuments(userId, query, limit);
}

export async function deleteDocument(userId, documentId) {
  return await documentProcessor.deleteDocument(userId, documentId);
}

export function chunkText(text, chunkSize = CHUNK_SIZE, overlap = CHUNK_OVERLAP) {
  return documentProcessor.chunkText(text, chunkSize, overlap);
}

export default documentProcessor;