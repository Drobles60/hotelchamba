from pymongo import MongoClient
import os
from dotenv import load_dotenv

load_dotenv()
try:
    client = MongoClient(os.environ.get('MONGO_URL', 'mongodb://localhost:27017'), serverSelectionTimeoutMS=2000)
    client.server_info()
    print("SUCCESS: Connected to MongoDB")
except Exception as e:
    print(f"FAILURE: {e}")
