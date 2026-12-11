from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException, Header
from pydantic import BaseModel, Field

from app.core.config import get_settings
from app.services.audit import write_audit

from app.rag.workflow import ask
from app.rag.vectorstore import add_documents

from app.services.ingestion import (
    load_file,
    chunk_documents,
    SUPPORTED,
)


router = APIRouter(prefix="/api")
settings = get_settings()


# --------------------------------------------------
# CHAT REQUEST MODEL
# --------------------------------------------------

class ChatRequest(BaseModel):
    question: str = Field(
        min_length=2,
        max_length=3000
    )


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@router.get("/health")
def health():
    return {
        "status": "ok",
        "service": settings.app_name
    }


# --------------------------------------------------
# CHAT ENDPOINT
# --------------------------------------------------

@router.post("/chat")
def chat(payload: ChatRequest):

    try:
        result = ask(payload.question)

        write_audit(
            payload.question,
            result["source_used"],
            result.get("trace", [])
        )

        return {
            "answer": result["answer"],
            "source_used": result["source_used"],
            "trace": result.get("trace", []),
            "citations": result.get("citations", []),
            "rewritten_query": result.get(
                "current_query",
                payload.question
            ),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc)
        ) from exc


# --------------------------------------------------
# DOCUMENT INGESTION ENDPOINT
# --------------------------------------------------

@router.post("/ingest")
async def ingest(
    file: UploadFile = File(...),
    x_admin_key: str = Header(default="")
):

    # Admin authentication
    if x_admin_key != settings.admin_api_key:
        raise HTTPException(
            status_code=401,
            detail="Invalid admin key"
        )

    # Validate filename and extension
    filename = Path(
        (file.filename or "").replace("\\", "/")
    ).name

    if not filename:
        raise HTTPException(
            status_code=400,
            detail="Invalid filename"
        )

    suffix = Path(filename).suffix.lower()

    if suffix not in SUPPORTED:
        raise HTTPException(
            status_code=400,
            detail=f"Supported: {', '.join(sorted(SUPPORTED))}"
        )

    # Save uploaded document
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)

    dest = upload_dir / filename

    try:
        content = await file.read()

        if not content:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty"
            )

        dest.write_bytes(content)

        # Load document
        docs = load_file(dest)

        # Generate chunks
        chunks = chunk_documents(docs)

        if not chunks:
            raise HTTPException(
                status_code=400,
                detail="No readable content found in the uploaded file"
            )

        # Store vectors in Pinecone
        ids = add_documents(chunks)

        return {
            "message": "Document indexed successfully",
            "file": dest.name,
            "documents": len(docs),
            "chunks": len(chunks),
            "ids_created": len(ids)
        }

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Document ingestion failed: {str(exc)}"
        ) from exc

    finally:
        await file.close()