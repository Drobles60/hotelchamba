import os
from mongomock import MongoClient

class AsyncMockCollection:
    def __init__(self, collection):
        self._collection = collection

    async def find_one(self, *args, **kwargs):
        return self._collection.find_one(*args, **kwargs)

    async def insert_one(self, document):
        result = self._collection.insert_one(document)
        return type('InsertOneResult', (), {'inserted_id': result.inserted_id})()

    async def insert_many(self, documents):
        result = self._collection.insert_many(documents)
        return type('InsertManyResult', (), {'inserted_ids': result.inserted_ids})()

    async def update_one(self, query, update, **kwargs):
        result = self._collection.update_one(query, update, **kwargs)
        m_count = getattr(result, 'modified_count', 0)
        ma_count = getattr(result, 'matched_count', 0)
        return type('UpdateResult', (), {'modified_count': m_count, 'matched_count': ma_count})()

        
    async def delete_one(self, query, **kwargs):
        result = self._collection.delete_one(query, **kwargs)
        return type('DeleteResult', (), {'deleted_count': result.deleted_count})()


    async def delete_many(self, query):
        result = self._collection.delete_many(query)
        return type('DeleteResult', (), {'deleted_count': result.deleted_count})()

    def find(self, *args, **kwargs):
        cursor = self._collection.find(*args, **kwargs)
            
        class AsyncCursor:
            def __init__(self, c):
                self._cursor = c
            def sort(self, *sargs, **skwargs):
                self._cursor = self._cursor.sort(*sargs, **skwargs)
                return self
            def limit(self, length):
                if isinstance(length, int) and length > 0:
                    self._cursor = self._cursor.limit(length)
                return self
            def skip(self, length):
                if isinstance(length, int) and length > 0:
                    self._cursor = self._cursor.skip(length)
                return self
            async def to_list(self, length=None):
                return list(self._cursor)
        return AsyncCursor(cursor)
        
    async def count_documents(self, query):
        return self._collection.count_documents(query)

    async def aggregate(self, pipeline):
        class AsyncCursor:
            def __init__(self, res):
                self._res = res
            async def to_list(self, length):
                return list(self._res)
        
        # Super basic aggregation mock just for the dashboard 
        result = []
        if pipeline and "$group" in pipeline[0]:
            group = pipeline[0]["$group"]
            _id = group.get("_id")
            if _id == "$status":
                statuses = {}
                for doc in self._collection.find():
                    s = doc.get("status")
                    statuses[s] = statuses.get(s, 0) + 1
                result = [{"_id": k, "count": v} for k, v in statuses.items()]
            elif _id is None and "total" in group:
                total = sum(d.get("total_price", 0) for d in self._collection.find())
                result = [{"_id": None, "total": total}]
        return AsyncCursor(result)


class AsyncMockDatabase:
    def __init__(self, db):
        self._db = db

    def __getitem__(self, name):
        return AsyncMockCollection(self._db[name])

    def __getattr__(self, name):
        return AsyncMockCollection(self._db[name])

class AsyncMockClient:
    def __init__(self, *args, **kwargs):
        self._client = MongoClient()

    def __getitem__(self, name):
        return AsyncMockDatabase(self._client[name])

    def __getattr__(self, name):
        return AsyncMockDatabase(self._client[name])

client = AsyncMockClient()
db = client[os.environ.get('DB_NAME', 'hotelchamba')]
