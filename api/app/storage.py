"""Lưu ảnh trên MinIO (S3). Bucket đọc công khai, DB lưu URL đầy đủ."""
import io
import json
import time

from minio import Minio

from app.config import settings

client = Minio(settings.minio_endpoint, access_key=settings.minio_access_key, secret_key=settings.minio_secret_key, secure=settings.minio_secure)

_PUBLIC_READ = {
    "Version": "2012-10-17",
    "Statement": [{
        "Effect": "Allow", "Principal": {"AWS": ["*"]}, "Action": ["s3:GetObject"],
        "Resource": [f"arn:aws:s3:::{settings.minio_bucket}/*"],
    }],
}


def ensure_bucket(retries: int = 30) -> None:
    """Tạo bucket + policy đọc công khai. Thử lại vì MinIO có thể chưa sẵn sàng lúc API khởi động."""
    for i in range(retries):
        try:
            if not client.bucket_exists(settings.minio_bucket):
                client.make_bucket(settings.minio_bucket)
            client.set_bucket_policy(settings.minio_bucket, json.dumps(_PUBLIC_READ))
            return
        except Exception:
            if i == retries - 1:
                raise
            time.sleep(1)


def public_url(key: str) -> str:
    return f"{settings.minio_public_url.rstrip('/')}/{settings.minio_bucket}/{key}"


def upload_bytes(data: bytes, key: str, content_type: str) -> str:
    client.put_object(settings.minio_bucket, key, io.BytesIO(data), len(data), content_type=content_type)
    return public_url(key)


def sniff_image(data: bytes) -> tuple[str, str] | None:
    """Nhận dạng theo nội dung (không tin Content-Type do client gửi) -> (content_type, đuôi file)."""
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", ".png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp", ".webp"
    return None
