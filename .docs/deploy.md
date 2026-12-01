# Triển khai lên máy chủ thật

Mặc định repo chạy ở chế độ dev (`localhost`). Đi theo danh sách dưới đây khi đưa lên máy chủ.

## 1. Kiến trúc

Một VPS Linux có Docker và 3 tên miền trỏ (bản ghi A) về IP máy chủ. Caddy trong `docker-compose.prod.yml` tự xin chứng chỉ HTTPS và làm reverse proxy; chỉ cổng 80/443 mở ra ngoài.

| Tên miền (ví dụ)   | Proxy tới      | Dùng cho                                  |
|--------------------|----------------|-------------------------------------------|
| `shop.example.com` | `web:80`       | giao diện                                 |
| `api.example.com`  | `api:8000`     | API (giới hạn body 6MB cho upload ảnh)    |
| `img.example.com`  | `minio:9000`   | ảnh công khai, **chỉ cho GET/HEAD**       |

Postgres, API, web và MinIO không publish cổng ra Internet. Console MinIO chỉ bind `127.0.0.1:9001` (vào bằng SSH tunnel: `ssh -L 9001:127.0.0.1:9001 user@server`). `pgweb` thuộc profile `dev` nên không chạy trên prod.

## 2. Biến môi trường (`.env`, tạo mới trên máy chủ)

```
POSTGRES_USER=cocoon
POSTGRES_PASSWORD=<mật khẩu dài, ngẫu nhiên>
POSTGRES_DB=cocoon
SECRET_KEY=<chuỗi ngẫu nhiên >= 32 ký tự>      # openssl rand -hex 32
MINIO_ROOT_USER=<đổi>
MINIO_ROOT_PASSWORD=<đổi, dài>
SHOP_DOMAIN=shop.example.com
API_DOMAIN=api.example.com
IMG_DOMAIN=img.example.com
CORS_ORIGINS=https://shop.example.com            # không có dấu / cuối
VITE_API_URL=https://api.example.com             # nhúng vào web lúc build
MINIO_PUBLIC_URL=https://img.example.com         # URL ảnh được lưu vào DB
```

- Không dùng mật khẩu/khoá mặc định. Đổi `SECRET_KEY` sẽ làm mọi người dùng phải đăng nhập lại.
- `VITE_API_URL` và `MINIO_PUBLIC_URL` phải đặt đúng **trước** khi build và seed: một cái nằm trong bản build web, một cái được ghi vào DB cùng URL ảnh. Đổi tên miền ảnh sau này thì phải cập nhật lại URL ảnh trong DB.

## 3. MinIO

- Image MinIO community không còn được đăng công khai (Docker Hub / quay.io), nên repo **build từ mã nguồn chính thức, ghim phiên bản** trong `minio/Dockerfile` (hiện `RELEASE.2025-10-15T17-29-55Z`, chạy bằng user không phải root, có healthcheck). Dev và prod dùng cùng image này (`cocoon-minio`).
- Nâng cấp: đổi `MINIO_VERSION` trong `minio/Dockerfile` (xem tag tại https://github.com/minio/minio/tags), rồi `docker compose build minio && docker compose up -d minio`.
- Bucket `cocoon` và policy đọc công khai được API tạo tự động khi khởi động. Ghi ảnh chỉ qua API (admin đăng nhập); truy cập ẩn danh vào MinIO chỉ được đọc. Đã kiểm tra: PUT ẩn danh trả 403.
- Dùng S3 ngoài (R2, AWS S3...) thay cho MinIO: bỏ service `minio`, đặt `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_SECURE=true` cho API.

## 4. Khởi chạy lần đầu

```bash
git clone <repo> && cd cocoon
cp .env.example .env        # điền giá trị thật như mục 2
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
docker compose exec api python seed.py          # tuỳ chọn: dữ liệu mẫu (xem lưu ý bên dưới)
docker compose run --rm api python create_user.py <email> <mat_khau> "<Tên>" admin
```

Lần build đầu mất vài phút vì MinIO được biên dịch từ mã nguồn. Migration (`alembic upgrade head`) chạy tự động khi container `api` khởi động. Nên đặt alias `docker compose -f docker-compose.yml -f docker-compose.prod.yml` thành biến shell hoặc dùng `COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml` trong `.env`.

**Lưu ý seed**: dữ liệu mẫu là nội dung minh hoạ. Đừng seed trên site thật nếu đã có nội dung riêng, và đừng dùng các tài khoản trong `.docs/test-accounts.md`.

## 5. Kiểm tra sau khi lên

1. `https://API_DOMAIN/products` trả JSON; `https://SHOP_DOMAIN` mở được giao diện.
2. Đăng nhập admin, upload thử một ảnh sản phẩm; ảnh phải mở được ở `https://IMG_DOMAIN/cocoon/...`.
3. `curl -X PUT https://IMG_DOMAIN/cocoon/x` phải bị từ chối (405).
4. Từ ngoài máy chủ, cổng 5432, 8000, 9000, 9001 phải đóng.

## 6. Sao lưu

- Postgres: `docker compose exec -T db pg_dump -U cocoon cocoon > backup.sql` (đặt cron hằng ngày, lưu ra ngoài máy chủ).
- Ảnh: sao lưu volume `miniodata` (hoặc dùng S3 có versioning).

## 7. Giới hạn đã biết của MVP (cân nhắc trước khi mở rộng)

- **Giới hạn đăng nhập sai** (5 lần/email/5 phút) lưu trong bộ nhớ của tiến trình API: chỉ đúng khi chạy **1 worker/1 container**. Nếu scale nhiều tiến trình, chuyển sang Redis hoặc bảng DB. Chưa có giới hạn cho đăng ký, đánh giá, nhận tin (nên đặt rate-limit ở reverse proxy, ví dụ `limit_req` của nginx).
- Chưa có **quên mật khẩu** và email giao dịch (cần SMTP/dịch vụ gửi mail).
- Token đăng nhập (JWT) sống 7 ngày, lưu ở `localStorage`; chưa có thu hồi token.
- Chỉ thanh toán COD, chưa quản lý tồn kho.
- Test: `docker compose run --rm api sh -c "pip install -q -r requirements-dev.txt && pytest"` (dùng DB `cocoon_test`, tự tạo).

## 8. Triển khai sau gateway nginx chung (VPS Maox)

Cách đang dùng trên VPS có sẵn gateway `maox_gateway` (mạng `maox-internal`), thay cho Caddy ở mục 1–4:

1. `.env` đặt `COMPOSE_FILE=docker-compose.yml:docker-compose.maox.yml`, `VITE_API_URL=https://<domain>/api`, `MINIO_PUBLIC_URL=https://<domain>/media`, `CORS_ORIGINS=https://<domain>`.
2. `docker-compose.maox.yml` không publish cổng; `web`, `api`, `minio` nhập mạng `maox-internal` với tên `cocoon_web`, `cocoon_api`, `cocoon_minio`.
3. Lấy chứng chỉ bằng certbot (webroot), rồi thêm khối trong `deploy/cocoon.maox.conf` vào `nginx/prod.conf` của gateway và `nginx -t && nginx -s reload`.
4. Image MinIO build sẵn ở máy khác rồi `docker save | docker load` lên VPS để khỏi biên dịch trên máy chủ nhỏ.
