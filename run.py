from app.core.config import get_settings

settings = get_settings()

print("Application Name:", settings.app_name)