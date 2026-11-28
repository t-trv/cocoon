# tai khoan test (chi dung dev)

| role  | email           | mat khau  | ghi chu                              |
|-------|-----------------|-----------|--------------------------------------|
| admin | admin@cocoon.vn | admin123  | tao bang script, vao /admin          |
| user  | u1@x.vn         | secret1   | tao qua dang ky, chua co don         |

## tao them
- user: dang ky tren web (/dang-ky), mac dinh role `user`
- admin / role khac (script backend):
  `docker compose run --rm api python create_user.py <email> <mat_khau> <ten> <role>`

## minio (luu anh san pham / bai viet)
- console: http://localhost:9001 | user `cocoonminio` | mat khau `cocoonminio-secret` (mac dinh dev, doi qua MINIO_ROOT_USER / MINIO_ROOT_PASSWORD trong .env)
- anh phuc vu cong khai: http://localhost:9000/cocoon/<products|posts>/<file>
- admin upload anh trong form san pham / bai viet (POST /admin/upload, jpg/png/webp, toi da 5MB)
- seed.py upload anh mau tu `api/seed_images/` len minio; logo va banner van la file tinh trong web/public

## luu y
- doi mat khau admin truoc khi dua len moi truong that
- xoa sach du lieu thu: `docker compose down -v`, sau do dung lai va chay `python seed.py`
