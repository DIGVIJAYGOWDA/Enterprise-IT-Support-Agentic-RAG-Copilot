from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.api.routes import router
from app.core.config import get_settings, BASE_DIR
from app.core.logging import configure_logging
from app.services.audit import init_db


# Configuration
configure_logging()
settings = get_settings()


# Application startup and shutdown
@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


# Initialize FastAPI
app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Enterprise IT Support Agentic RAG Copilot",
    lifespan=lifespan
)


# Register API routes
app.include_router(router)


# Serve static files
STATIC_DIR = BASE_DIR / "static"

app.mount(
    "/static",
    StaticFiles(directory=str(STATIC_DIR)),
    name="static"
)


# Configure Jinja2 templates
templates = Jinja2Templates(
    directory=str(BASE_DIR / "templates")
)


# Homepage
@app.get("/", response_class=HTMLResponse)
def home(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={
            "request": request,
            "app_name": settings.app_name
        }
    )