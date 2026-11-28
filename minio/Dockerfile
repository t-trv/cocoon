# MinIO community edition không còn đăng image công khai (Docker Hub / quay.io) nên build từ mã nguồn chính thức,
# ghim đúng phiên bản. Đổi MINIO_VERSION để nâng cấp (tag tại https://github.com/minio/minio/tags).
FROM golang:1.25-alpine AS build
ARG MINIO_VERSION=RELEASE.2025-10-15T17-29-55Z
RUN apk add --no-cache git
RUN CGO_ENABLED=0 go install -trimpath -ldflags "-s -w" github.com/minio/minio@${MINIO_VERSION}

FROM alpine:3.22
RUN apk add --no-cache ca-certificates curl && adduser -D -u 1001 minio && mkdir /data && chown minio /data
COPY --from=build /go/bin/minio /usr/bin/minio
USER minio
VOLUME /data
EXPOSE 9000 9001
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD curl -fs http://localhost:9000/minio/health/live || exit 1
ENTRYPOINT ["minio"]
CMD ["server", "/data", "--console-address", ":9001"]
