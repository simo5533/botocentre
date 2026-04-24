# RAG Setup Guide

## Overview

RAG (Retrieval-Augmented Generation) enhances the AI assistant with semantic search over a knowledge base of documents.

## Architecture

1. **Ingestion**: Documents are chunked and embedded
2. **Storage**: Chunks stored in database with embeddings
3. **Retrieval**: Semantic search finds relevant chunks
4. **Generation**: AI uses chunks as context for responses

## Setup

### 1. Database Migration

```bash
npx prisma migrate dev --name add_rag_models
npx prisma generate
```

### 2. Seed Knowledge Base

```bash
npx ts-node scripts/seed-knowledge-base.ts
```

This will:
- Create initial documents (attestations, inscriptions, etc.)
- Chunk the documents
- Generate embeddings (requires OpenAI API key)
- Store in database

### 3. Ingest Custom Documents

```bash
# Via API
curl -X POST http://localhost:3000/api/rag/ingest \
  -H "Content-Type: application/json" \
  -H "Cookie: token=..." \
  -d '{
    "title": "My Document",
    "content": "Document content...",
    "category": "guide",
    "source": "https://example.com"
  }'
```

## Usage

### Automatic

RAG is automatically used in chat responses. The system:
1. Retrieves relevant chunks for the question
2. Injects them as context
3. AI generates response with citations

### Manual Retrieval

```typescript
import { retrieveChunks } from '@/lib/rag/retrieval'

const chunks = await retrieveChunks('How to generate attestation?', {
  limit: 5,
  minScore: 0.6,
  category: 'procedure',
})
```

## Configuration

### Embeddings

- **Model**: `text-embedding-3-small` (default)
- **Dimensions**: 1536 (default)
- **Provider**: OpenAI (requires API key)

### Chunking

- **Chunk Size**: 1000 characters (default)
- **Overlap**: 200 characters (default)
- **Method**: Smart chunking (preserves context)

### Retrieval

- **Limit**: 5 chunks (default)
- **Min Score**: 0.6 (default)
- **Hybrid Search**: Enabled (70% semantic, 30% keyword)

## Categories

- `faq`: Frequently asked questions
- `procedure`: Step-by-step procedures
- `regulation`: Rules and regulations
- `guide`: General guides

## Troubleshooting

### No embeddings generated

- Check OpenAI API key is set
- Verify API key has embedding permissions
- Check logs for errors

### Low retrieval scores

- Regenerate embeddings: `regenerateEmbeddings()`
- Adjust `minScore` threshold
- Add more relevant documents

### Performance issues

- Reduce chunk limit
- Use category filtering
- Cache embeddings

## Best Practices

1. **Document Quality**: Well-structured documents = better chunks
2. **Categories**: Use consistent categories
3. **Sources**: Include source URLs for citations
4. **Updates**: Regenerate embeddings when documents change
5. **Testing**: Test retrieval with various queries

## PostgreSQL Migration

When migrating to PostgreSQL, you can:
- Use `@db.Text` for content fields
- Use pgvector for native vector search
- Improve performance with vector indexes

See `docs/MIGRATION_POSTGRES.md` for details.

