from app.services.ingestion import chunk_documents, load_file
from pathlib import Path
from app.rag.vectorstore import add_documents, get_vectorstore

docs = load_file(Path("data/sample_kb/company_it_handbook.md"))

print(f"Documents loaded: {len(docs)}")

chunks = chunk_documents(docs)

print(f"Chunks generated: {len(chunks)}")

ids = add_documents(chunks)

print(f"Vectors uploaded: {len(ids)}")

print("Document ingestion completed!")