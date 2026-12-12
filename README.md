<div align="center">

# ⚡ Enterprise IT Support Agentic RAG Copilot

### An evidence-aware IT support assistant powered by Agentic RAG.

**Retrieve internal knowledge first. Evaluate evidence. Use web search when needed.**

<br/>

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi)
![LangGraph](https://img.shields.io/badge/LangGraph-Agent_Workflow-1C3C3C?style=for-the-badge)
![Pinecone](https://img.shields.io/badge/Pinecone-Vector_Database-000000?style=for-the-badge)
![Groq](https://img.shields.io/badge/Groq-LLM-F55036?style=for-the-badge)
![Render](https://img.shields.io/badge/Deployed_on-Render-46E3B7?style=for-the-badge)

<br/>

**Private Knowledge Retrieval · Evidence Grading · Tavily Web Search · Query Rewriting · Document Ingestion**

<br/>

### 🚀 Live Application

[Open Enterprise IT Support Copilot](https://enterprise-it-support-agentic-rag-ofpl.onrender.com/)

</div>

---

## 📌 Table of Contents

- [Project Overview](#-project-overview)
- [Problem Statement](#-problem-statement)
- [Core Features](#-core-features)
- [Agentic RAG Workflow](#-agentic-rag-workflow)
- [System Architecture](#️-system-architecture)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Environment Variables](#-environment-variables)
- [Run Locally](#-run-locally)
- [Document Ingestion](#-document-ingestion)
- [API Endpoints](#-api-endpoints)
- [Deployment](#-deployment)
- [Security Notes](#-security-notes)

---

## 🌟 Project Overview

**Enterprise IT Support Agentic RAG Copilot** is a web-based IT support assistant that uses an agentic Retrieval-Augmented Generation (RAG) workflow to answer questions using a private knowledge base.

Instead of immediately generating an answer, the application retrieves relevant internal documents and evaluates whether the retrieved information is sufficient. When internal evidence is weak, it can use **Tavily** for external web search. The workflow is orchestrated with **LangGraph**, exposed through **FastAPI**, and uses **Groq** for LLM operations.

The application is deployed as a FastAPI web service on **Render**.

> **Core principle:** Retrieve first, assess the evidence, and then decide how to answer.

---

## 🏢 Problem Statement

IT teams repeatedly receive questions about topics such as:

- VPN access and connectivity
- Password and multi-factor authentication (MFA)
- Software installation and access
- Common laptop and application issues
- Internal IT policies and support procedures

Finding the right answer across multiple documents can take time. A basic chatbot may also produce answers that are not supported by the available company information.

This project addresses that problem with a workflow that:

1. Searches the private knowledge base first.
2. Grades retrieved evidence for relevance.
3. Uses external search when private evidence is insufficient.
4. Rewrites a query and retries retrieval when needed.
5. Generates responses using the selected evidence.

The repository includes sample IT knowledge documents to demonstrate private knowledge retrieval. These are sample project materials, not documentation from a real company.

---

## 🎯 Core Features

| Feature | Description |
|---|---|
| Private knowledge retrieval | Retrieves relevant content from the Pinecone knowledge base. |
| Evidence grading | Evaluates whether retrieved content is relevant and sufficient to answer the question. |
| Web search fallback | Uses Tavily when internal knowledge does not provide adequate evidence. |
| Query rewriting | Rephrases a weak query to improve a subsequent retrieval attempt. |
| Agentic orchestration | Uses LangGraph to manage the workflow and conditional transitions. |
| Document ingestion | Loads supported documents, splits their text into chunks, creates embeddings, and indexes them in Pinecone. |
| Chat interface | Provides a browser-based interface served by the FastAPI application. |
| Decision trace | Returns workflow/source information with the chat response for visibility into the retrieval path. |

---

## 🔄 Agentic RAG Workflow

A conventional RAG pipeline often follows:

```text
Question → Retrieve Context → Generate Answer
```

This project adds evidence evaluation and conditional routing:

```text
                  ┌────────────────────┐
                  │   User Question    │
                  └─────────┬──────────┘
                            │
                            ▼
                  ┌────────────────────┐
                  │  LangGraph Router  │
                  └─────────┬──────────┘
                            │
                            ▼
                  ┌────────────────────┐
                  │ Retrieve from      │
                  │ Pinecone Knowledge │
                  └─────────┬──────────┘
                            │
                            ▼
                  ┌────────────────────┐
                  │ Grade KB Evidence  │
                  └─────────┬──────────┘
                            │
                  ┌─────────┴─────────┐
                  │                   │
                Sufficient          Weak
                  │                   │
                  ▼                   ▼
          ┌──────────────┐   ┌─────────────────┐
          │ Generate     │   │ Tavily Web      │
          │ from KB      │   │ Search          │
          └──────────────┘   └────────┬────────┘
                                      │
                                      ▼
                            ┌─────────────────┐
                            │ Grade Web       │
                            │ Evidence        │
                            └────────┬────────┘
                                     │
                           ┌─────────┴─────────┐
                           │                   │
                        Sufficient          Weak
                           │                   │
                           ▼                   ▼
                    ┌────────────┐    ┌────────────────┐
                    │ Generate   │    │ Rewrite Query  │
                    │ from Web   │    │ and Retry      │
                    └────────────┘    └────────────────┘
```

### Workflow stages

1. **Route the question:** Identify whether the message should enter the IT-support retrieval workflow or be handled directly.
2. **Retrieve private context:** Search the Pinecone index for relevant document chunks.
3. **Grade private evidence:** Assess whether the retrieved context is useful and sufficient.
4. **Search externally:** If private evidence is weak, use Tavily to retrieve relevant web information.
5. **Grade web evidence:** Evaluate the external results before using them.
6. **Rewrite and retry:** If the evidence remains inadequate, rewrite the query and retry retrieval within the configured retry limit.
7. **Generate the response:** Produce an answer using the selected evidence, or indicate when sufficient evidence is unavailable.

The retry limit prevents the workflow from repeatedly cycling without progress.

---

## 🏗️ System Architecture

```text
                 ┌────────────────────────┐
                 │       End User         │
                 └────────────┬───────────┘
                              │
                              ▼
                 ┌────────────────────────┐
                 │ Browser UI             │
                 │ HTML / CSS / JavaScript│
                 └────────────┬───────────┘
                              │
                              ▼
                 ┌────────────────────────┐
                 │        FastAPI         │
                 │    Application API     │
                 └────────────┬───────────┘
                              │
                              ▼
                 ┌────────────────────────┐
                 │       LangGraph        │
                 │   Agentic RAG Flow     │
                 └───────┬────────┬───────┘
                         │        │
              ┌──────────┘        └────────────┐
              ▼                                ▼
     ┌──────────────────┐             ┌─────────────────┐
     │ Pinecone         │             │ Tavily          │
     │ Private Knowledge│             │ Web Search      │
     └────────┬─────────┘             └────────┬────────┘
              │                                │
              └──────────────┬─────────────────┘
                             ▼
                   ┌──────────────────┐
                   │ Groq LLM         │
                   │ Evaluation and   │
                   │ Answer Generation│
                   └──────────────────┘

        HuggingFace Sentence Transformers
        provides local text embeddings for Pinecone.
```

### Component responsibilities

| Component | Responsibility |
|---|---|
| FastAPI | Serves the web application and exposes the application endpoints. |
| HTML, CSS and JavaScript | Provides the browser-based user interface. |
| LangGraph | Orchestrates routing, retrieval, evidence grading, query rewriting and answer generation. |
| Groq | Provides the LLM used for the agent workflow. |
| HuggingFace Sentence Transformers | Generates local text embeddings using `all-MiniLM-L6-v2`. |
| Pinecone | Stores and retrieves embedded document chunks. |
| Tavily | Provides external web search when internal evidence is insufficient. |
| SQLite | Supports the application's query decision-path audit logging. |
| Render | Hosts the deployed FastAPI web service. |

---

## 🧰 Technology Stack

| Layer | Technology | Usage |
|---|---|---|
| Language | Python 3.11 | Application development |
| Backend | FastAPI | Web server and API |
| ASGI server | Uvicorn | Runs the FastAPI application |
| Agent orchestration | LangGraph | Stateful agent workflow |
| LLM integration | LangChain Groq | Connects the workflow to Groq |
| LLM provider | Groq | Routing, grading, rewriting and response generation |
| Embeddings | HuggingFace Sentence Transformers | Local embedding generation |
| Embedding model | `all-MiniLM-L6-v2` | 384-dimensional sentence embeddings |
| Vector database | Pinecone | Vector storage and similarity retrieval |
| Web search | Tavily | External information retrieval |
| Frontend | HTML, CSS, JavaScript | Browser-based chat interface |
| Audit logging | SQLite | Query/workflow decision logging |
| Deployment | Render | Cloud deployment |

**Embedding note:** The project uses the local HuggingFace `all-MiniLM-L6-v2` model for embeddings. It does not require OpenAI embeddings such as `text-embedding-3-small` for this setup.

---

## 📁 Project Structure

The following is the intended application layout represented by the project:

```text
FDE_Agentic_RAG_IT_Copilot/
│
├── app/
│   ├── api/
│   │   └── routes.py
│   │
│   ├── core/
│   │   ├── config.py
│   │   └── logging.py
│   │
│   ├── rag/
│   │   ├── state.py
│   │   ├── vectorstore.py
│   │   └── workflow.py
│   │
│   ├── services/
│   │   ├── audit.py
│   │   └── ingestion.py
│   │
│   └── main.py
│
├── data/
│   └── sample_kb/
│
├── static/
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
│
├── templates/
│   └── index.html
│
├── tests/
│   └── test_ingestion.py
│
├── uploads/
├── .env.example
├── Dockerfile
├── ingest_sample_kb.py
├── requirements.txt
├── run.py
└── README.md
```

---

## 🔑 Environment Variables

Create a `.env` file in the project root. Add the credentials for the services used by the application.

```env
# Groq
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b

# Pinecone
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_INDEX_NAME=fde-it-support-rag
PINECONE_NAMESPACE=company-it-kb

# Tavily
TAVILY_API_KEY=your_tavily_api_key

# Embeddings
EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2

# Application security
ADMIN_API_KEY=replace_with_a_secure_value

# Application environment
APP_ENV=development
```

### Variable reference

| Variable | Purpose |
|---|---|
| `GROQ_API_KEY` | Authenticates requests to Groq. |
| `GROQ_MODEL` | Selects the Groq model used by the application. |
| `PINECONE_API_KEY` | Authenticates with Pinecone. |
| `PINECONE_INDEX_NAME` | Identifies the Pinecone index. |
| `PINECONE_NAMESPACE` | Selects the namespace used for the knowledge base. |
| `TAVILY_API_KEY` | Authenticates Tavily web-search requests. |
| `EMBEDDING_MODEL` | Identifies the HuggingFace sentence-transformer model. |
| `ADMIN_API_KEY` | Protects administrative/document-ingestion operations where configured. |
| `APP_ENV` | Identifies the application environment. |

The embedding model runs locally through Sentence Transformers. An OpenAI API key is therefore not required for embedding generation in this configuration.

> Keep your real `.env` file private. Never commit API keys or credentials to GitHub.

---

## 🚀 Run Locally

### Prerequisites

- Python 3.11
- Git
- API credentials for Groq, Pinecone and Tavily
- A Pinecone index configured for 384-dimensional embeddings

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd FDE_Agentic_RAG_IT_Copilot
```

### 2. Create and activate a virtual environment

```bash
python -m venv venv
```

**Windows PowerShell**

```powershell
.\venv\Scripts\Activate.ps1
```

**macOS / Linux**

```bash
source venv/bin/activate
```

### 3. Install dependencies

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

The project uses the Groq and HuggingFace LangChain integrations, including `langchain-groq`, `langchain-huggingface`, and `sentence-transformers`.

### 4. Configure environment variables

Create `.env` in the root directory and populate it with the values described in [Environment Variables](#-environment-variables).

### 5. Ingest the sample knowledge base

If the repository's sample ingestion script is present, run:

```bash
python ingest_sample_kb.py
```

This loads the sample documents, splits them into chunks, generates embeddings and stores them in Pinecone.

### 6. Start the application

```bash
python run.py
```

Open the local application:

```text
http://127.0.0.1:8000
```

FastAPI's interactive API documentation is available at:

```text
http://127.0.0.1:8000/docs
```

---

## 📄 Document Ingestion

The ingestion service supports the following file formats:

- PDF (`.pdf`)
- Text (`.txt`)
- Markdown (`.md`)
- Word documents (`.docx`)

### Ingestion pipeline

```text
       Document Upload / Sample File
                   │
                   ▼
           File Type Validation
                   │
                   ▼
             Document Loading
                   │
                   ▼
             Text Extraction
                   │
                   ▼
             Text Chunking
                   │
                   ▼
       HuggingFace Embedding Model
                   │
                   ▼
           Pinecone Vector Index
                   │
                   ▼
          Available for Retrieval
```

The configured text splitter uses:

- **Chunk size:** 900 characters
- **Chunk overlap:** 120 characters

Chunk overlap helps preserve context across adjacent document segments.

---

## 🔌 API Endpoints

The FastAPI application exposes the following application routes:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Checks application health. |
| `POST` | `/api/chat` | Accepts a question and returns an answer with workflow/source information. |
| `POST` | `/api/ingest` | Accepts a document for ingestion into the knowledge base. |

### `POST /api/chat`

Example request shape:

```json
{
  "question": "How do I reset my company password?"
}
```

The chat response includes the generated answer and workflow/source information. The exact response fields are defined by the current API implementation.

### `POST /api/ingest`

Used to submit a supported document for ingestion. Where admin-key protection is enabled, provide the configured key using the `X-Admin-Key` request header.

---

## ☁️ Deployment

The application is deployed on **Render** as a FastAPI web service and is served using Uvicorn.

### Live application

[Enterprise IT Support Agentic RAG Copilot](https://enterprise-it-support-agentic-rag-ofpl.onrender.com/)

For a deployment from a connected Git repository, Render uses the repository's configured build and start commands and the environment variables supplied in the service settings.

Make sure the required service credentials are configured in Render's environment settings. Do not upload or commit the local `.env` file.

---

## 🔐 Security Notes

Before using the application with real enterprise information:

- Keep `.env` out of version control.
- Store API keys as environment variables.
- Use a strong, unique `ADMIN_API_KEY`.
- Restrict access to document-ingestion operations.
- Avoid uploading confidential documents unless the storage and data-handling arrangements have been reviewed.
- Apply appropriate authentication and authorization before exposing the application to an organization.
- Review logging and retention practices before processing sensitive support requests.

This project is a demonstration of an Agentic RAG application. A production enterprise rollout would require additional identity management, access controls, monitoring, and security review.

---

## 💡 What This Project Demonstrates

This project brings together several practical components of an applied AI application:

- **Retrieval-Augmented Generation:** Answers questions using retrieved document context.
- **Agentic workflows:** Uses LangGraph to make conditional decisions instead of following a single fixed RAG chain.
- **Vector search:** Uses Pinecone to retrieve semantically relevant document chunks.
- **Local embeddings:** Uses HuggingFace Sentence Transformers rather than a hosted OpenAI embedding model.
- **LLM integration:** Connects to Groq through LangChain.
- **Web-grounded fallback:** Uses Tavily when private knowledge does not provide adequate evidence.
- **Backend development:** Exposes the workflow through FastAPI.
- **Deployment:** Runs as a hosted web service on Render.

---

<div align="center">

### ⚡ From question to evidence-backed answer.

**Enterprise IT Support Agentic RAG Copilot**

*An applied AI project demonstrating Agentic RAG, enterprise knowledge retrieval and full-stack AI application development.*

</div>
