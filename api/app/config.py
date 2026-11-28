from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file="../.env", extra="ignore")

    database_url: str = "postgresql+psycopg://cocoon:change-me@localhost:5432/cocoon"
    secret_key: str = "dev-secret"
    token_hours: int = 24 * 7
    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "cocoonminio"
    minio_secret_key: str = "cocoonminio-secret"
    minio_secure: bool = False  # true khi MinIO/S3 chạy HTTPS
    minio_bucket: str = "cocoon"
    minio_public_url: str = "http://localhost:9000"  # URL trình duyệt dùng để tải ảnh
    cors_origins: str = "http://localhost:5173,http://localhost:5174"  # ngăn cách bằng dấu phẩy
    free_ship_from: int = 99_000
    ship_fee: int = 30_000


settings = Settings()
