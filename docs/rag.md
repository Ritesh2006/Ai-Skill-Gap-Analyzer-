# RAG System Architecture

## Knowledge Ingestion & Vector Retrieval
- **Document Store**: Ingests industry career guidelines, skill rubrics, interview questions, and job description patterns.
- **Chunking Strategy**: Recursive character chunking (500 tokens, 50 token overlap) with rich metadata tagging.
- **Vector Database**: PostgreSQL + `pgvector` abstraction interface supporting cosine distance indexing.
- **Reranker**: Priority-score weighting based on metadata exact match (industry, target role, experience level).
