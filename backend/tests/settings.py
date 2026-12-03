from config.settings import *

SECRET_KEY = "gobernatik-test-key"
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}}
