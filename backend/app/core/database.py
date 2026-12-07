import json
import os
import re
import socket
from datetime import datetime, timezone
from bson import ObjectId
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)

client = None
db = None
is_file_storage = False

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data")
os.makedirs(DATA_DIR, exist_ok=True)


class AsyncCursor:
    def __init__(self, items):
        self._items = items
        self._sort_key = None
        self._sort_direction = 1
        self._skip = 0
        self._limit = None

    def sort(self, key_or_list, direction=1):
        if isinstance(key_or_list, list):
            self._sort_key, self._sort_direction = key_or_list[0]
        else:
            self._sort_key = key_or_list
            self._sort_direction = direction
        return self

    def skip(self, n):
        self._skip = n
        return self

    def limit(self, n):
        self._limit = n
        return self

    async def to_list(self, length=None):
        items = list(self._items)
        if self._sort_key:
            def sort_val(x):
                v = x.get(self._sort_key)
                if isinstance(v, (datetime, str, int, float)):
                    return str(v)
                return ""
            items.sort(key=sort_val, reverse=(self._sort_direction == -1))

        if self._skip:
            items = items[self._skip:]
        lim = self._limit if self._limit is not None else length
        if lim is not None:
            items = items[:lim]
        return items


class AsyncFileCollection:
    def __init__(self, name: str):
        self.name = name
        self.filepath = os.path.join(DATA_DIR, f"{name}.json")
        self._data = self._load()

    def _load(self):
        if not os.path.exists(self.filepath):
            return []
        try:
            with open(self.filepath, "r", encoding="utf-8") as f:
                records = json.load(f)
                for r in records:
                    if "_id" in r and isinstance(r["_id"], str) and len(r["_id"]) == 24:
                        try:
                            r["_id"] = ObjectId(r["_id"])
                        except Exception:
                            pass
                    for k, v in list(r.items()):
                        if isinstance(v, str) and re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}", v):
                            try:
                                r[k] = datetime.fromisoformat(v)
                            except Exception:
                                pass
                return records
        except Exception as e:
            logger.error(f"Error loading {self.name}: {e}")
            return []

    def _save(self):
        try:
            serializable = []
            for r in self._data:
                item = {}
                for k, v in r.items():
                    if isinstance(v, ObjectId):
                        item[k] = str(v)
                    elif isinstance(v, datetime):
                        item[k] = v.isoformat()
                    else:
                        item[k] = v
                serializable.append(item)
            with open(self.filepath, "w", encoding="utf-8") as f:
                json.dump(serializable, f, indent=2)
        except Exception as e:
            logger.error(f"Error saving {self.name}: {e}")

    def _matches(self, doc, query):
        if not query:
            return True
        for k, v in query.items():
            if k == "$or":
                if not any(self._matches(doc, sub_q) for sub_q in v):
                    return False
            elif k == "$text":
                term = v.get("$search", "").lower()
                doc_str = json.dumps(str(doc)).lower()
                if term not in doc_str:
                    return False
            elif isinstance(v, dict):
                doc_val = doc.get(k)
                if "$in" in v:
                    if doc_val not in v["$in"]:
                        return False
                if "$nin" in v:
                    if doc_val in v["$nin"]:
                        return False
                if "$ne" in v:
                    if doc_val == v["$ne"]:
                        return False
                if "$lte" in v:
                    if doc_val is None or doc_val > v["$lte"]:
                        return False
                if "$gte" in v:
                    if doc_val is None or doc_val < v["$gte"]:
                        return False
                if "$regex" in v:
                    pattern = v["$regex"]
                    flags = re.IGNORECASE if v.get("$options") == "i" else 0
                    if not re.search(pattern, str(doc_val or ""), flags):
                        return False
            else:
                if doc.get(k) != v:
                    return False
        return True

    async def create_indexes(self, indexes):
        pass

    async def insert_one(self, doc):
        record = dict(doc)
        if "_id" not in record:
            record["_id"] = ObjectId()
        self._data.append(record)
        self._save()
        class InsertResult:
            def __init__(self, inserted_id):
                self.inserted_id = inserted_id
        return InsertResult(record["_id"])

    async def insert_many(self, docs):
        results = []
        for d in docs:
            res = await self.insert_one(d)
            results.append(res.inserted_id)
        class InsertManyResult:
            def __init__(self, ids):
                self.inserted_ids = ids
        return InsertManyResult(results)

    async def find_one(self, query=None, sort=None):
        query = query or {}
        matches = [d for d in self._data if self._matches(d, query)]
        if not matches:
            return None
        if sort:
            key, direction = sort[0]
            matches.sort(key=lambda x: str(x.get(key, "")), reverse=(direction == -1))
        return dict(matches[0])

    def find(self, query=None):
        query = query or {}
        matches = [dict(d) for d in self._data if self._matches(d, query)]
        return AsyncCursor(matches)

    async def count_documents(self, query=None):
        query = query or {}
        return len([d for d in self._data if self._matches(d, query)])

    async def update_one(self, query, update, upsert=False):
        matched = False
        for i, d in enumerate(self._data):
            if self._matches(d, query):
                matched = True
                if "$set" in update:
                    d.update(update["$set"])
                if "$inc" in update:
                    for ik, iv in update["$inc"].items():
                        d[ik] = d.get(ik, 0) + iv
                if "$push" in update:
                    for pk, pv in update["$push"].items():
                        if pk not in d:
                            d[pk] = []
                        d[pk].append(pv)
                self._data[i] = d
                break
        if not matched and upsert:
            new_doc = dict(query)
            if "$set" in update:
                new_doc.update(update["$set"])
            await self.insert_one(new_doc)
            matched = True
        self._save()
        class UpdateResult:
            def __init__(self, m):
                self.matched_count = 1 if m else 0
        return UpdateResult(matched)

    async def update_many(self, query, update):
        count = 0
        for i, d in enumerate(self._data):
            if self._matches(d, query):
                count += 1
                if "$set" in update:
                    d.update(update["$set"])
                self._data[i] = d
        self._save()
        class UpdateResult:
            def __init__(self, c):
                self.matched_count = c
        return UpdateResult(count)

    async def delete_many(self, query):
        initial = len(self._data)
        self._data = [d for d in self._data if not self._matches(d, query)]
        self._save()
        class DeleteResult:
            def __init__(self, deleted_count):
                self.deleted_count = deleted_count
        return DeleteResult(initial - len(self._data))


class AsyncFileDatabase:
    def __init__(self):
        self._collections = {}

    def __getattr__(self, name):
        if name not in self._collections:
            self._collections[name] = AsyncFileCollection(name)
        return self._collections[name]

    def __getitem__(self, name):
        return self.__getattr__(name)

    async def command(self, cmd):
        if cmd == "ping":
            return {"ok": 1.0}
        return {"ok": 1.0}


def is_mongo_listening(host="127.0.0.1", port=27017, timeout=0.2):
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except (socket.timeout, ConnectionRefusedError, OSError):
        return False


async def connect_db():
    global client, db, is_file_storage
    if not settings.USE_EMBEDDED_DB and is_mongo_listening():
        try:
            import motor.motor_asyncio
            test_client = motor.motor_asyncio.AsyncIOMotorClient(settings.MONGODB_URI)
            await test_client.admin.command("ping")
            client = test_client
            db = client[settings.MONGODB_DB_NAME]
            is_file_storage = False
            logger.info("Connected to live MongoDB instance successfully.")
            return
        except Exception as e:
            logger.warning(f"Could not connect to MongoDB despite port open: {e}")
            
    logger.info("Activating persistent embedded JSON database engine.")
    db = AsyncFileDatabase()
    is_file_storage = True


async def disconnect_db():
    global client
    if client:
        client.close()
        logger.info("Disconnected from MongoDB.")


def get_db():
    global db
    if db is None:
        db = AsyncFileDatabase()
    return db


async def init_indexes():
    if is_file_storage or db is None:
        return
    logger.info("Initializing MongoDB indexes...")
