# MemoryVault AI Ultimate Plus v3

Kho ảnh/video cá nhân theo tài khoản với Supabase Auth, private Storage, PWA offline cache, AI Search, AI Chat, OCR, Story Studio, People, Map, Timeline, Galaxy, Smart Cleanup, Backup Center và cấu hình app mobile qua Capacitor.

## Chạy nhanh

```bash
npm install
npm run dev
```

Không có `.env` -> app chạy Demo Mode.

## Supabase thật

Copy `.env.example` thành `.env`:

```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4.1-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
PORT=8787
```

Chạy `supabase/schema.sql` trong SQL Editor.

Mở hai terminal:

```bash
npm run server
npm run dev
```

## Auth

Đã có:
- Đăng nhập email/password
- Tạo tài khoản
- Tên hiển thị qua user metadata
- Quên mật khẩu / recovery
- Google OAuth button (cần bật Google Provider trong Supabase)
- Tách dữ liệu theo tài khoản bằng RLS

Trong Supabase Auth URL Configuration, thêm URL local/production vào Redirect URLs để password recovery và OAuth quay lại app đúng địa chỉ.

## Upload

- File <= 6 MB: standard upload
- File lớn: TUS resumable
- Pause/resume/retry
- Chọn nguyên folder
- Video thumbnail
- SHA-256 partial signature để phát hiện duplicate
- EXIF date/GPS
- AI tags
- OCR tùy chọn

## AI

Backend giữ `OPENAI_API_KEY`, không đưa key vào browser.

Có:
- Image description/tagging
- OCR text extraction
- Semantic search qua pgvector
- Chat với metadata ký ức
- AI Story Studio

## Tối ưu hiệu năng

- Gallery progressive rendering: 60 item đầu, tự nạp thêm khi scroll gần cuối.
- `React.memo` cho card.
- `loading="lazy"` + `decoding="async"` cho ảnh.
- Thumbnail video thay vì preload video gốc.
- Vite manual chunks: React / Supabase / media libs.
- PWA CacheFirst cho ảnh và preview video.
- Runtime cache có giới hạn entry/TTL.
- Chế độ Compact và Reduced Motion.

## Mobile

PWA có thể Add to Home Screen.

Capacitor:

```bash
npm run mobile:build
npx cap add android
npm run mobile:android
```

iOS cần macOS + Xcode:

```bash
npx cap add ios
npm run mobile:build
npm run mobile:ios
```

## Desktop sync

```bash
npm run sync
```

Cấu hình `SYNC_FOLDER`, `SYNC_EMAIL`, `SYNC_PASSWORD` theo README cũ/`.env`.

## Lưu ý bảo mật

Private Album PIN là lớp khóa UI bổ sung. File vẫn được bảo vệ chính bởi Supabase Auth + RLS + private bucket.

Nhận diện People trong bản này dùng nhãn do người dùng đặt; không tự suy đoán danh tính người thật.

End-to-end encryption hoàn chỉnh không được bật mặc định vì nó xung đột với AI server-side, thumbnail CDN và semantic indexing. Nếu cần zero-knowledge vault, nên triển khai thành một chế độ vault riêng với key chỉ nằm trên thiết bị.
