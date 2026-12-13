# Hướng dẫn cho agent: tạo video DramaCast

Đọc file này trước khi nhận một yêu cầu tạo video. `CLAUDE.md` mô tả kiến trúc và hợp đồng dữ liệu; file này là quy trình vận hành: chọn template, kiểm tra môi trường, chạy, rà soát, giao video, và các lỗi đã gặp.

## 1. Chọn template

| Yêu cầu của người dùng | Template | Ghi chú |
|---|---|---|
| Tán tỉnh, tâm lý nam/nữ, giao tiếp, ứng xử, "N câu/N tình huống" | `montage` | **Mặc định** cho thể loại này. Người dùng đã chọn phong cách này từ video mẫu của họ. |
| Cùng chủ đề nhưng muốn hoạt hình người que | `stickman` | Giọng nữ (`Leda`), không dùng clip Pixabay. |
| Tin tức, sự kiện, giải thích một hiện tượng | `news` | Cần dữ liệu crawl hoặc `--mock`. |
| Truyện tâm sự kiểu Threads/Reddit | `story` | Nền gameplay. |
| Tin công nghệ dạng thẻ đồ hoạ | `techcards` | |
| Bình luận bài đăng mạng xã hội | `social` | |

Nếu không rõ nên chọn gì, chọn `montage` cho chủ đề tình cảm/tâm lý, `news` cho các chủ đề khác.

## 2. Kiểm tra trước khi chạy

Chạy các lệnh từ gốc repo `C:\Users\pc\Desktop\project\mvp-DramaCast` (hoặc từ worktree của bạn).

1. **Proxy LLM.** Kịch bản được viết bằng Gemini 3.1 Pro qua `gemini-web2api` tại `127.0.0.1:8081`.
   ```powershell
   try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 http://127.0.0.1:8081/v1/models | Out-Null; "proxy OK" } catch { $_.Exception.Message }
   ```
   - Nhận `401 Unauthorized` nghĩa là proxy **đang chạy**, không phải lỗi.
   - Nhận `Unable to connect` nghĩa là proxy chưa chạy. Bật nó lên trong một tiến trình nền (công cụ shell với `run_in_background`):
     ```powershell
     Set-Location C:\Users\pc\Desktop\project\gemini-web2api; & .\.venv\Scripts\python.exe gemini_web2api.py
     ```
   - Nếu proxy báo lỗi cookie, chạy `backend/scripts/prepare_gemini_auth.py`. Không tự nhập mật khẩu hay cookie của người dùng.
2. **Khoá API.** `backend/.env` cần có `LLM_*`, `PIXABAY_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`. Chỉ kiểm tra **tên** khoá, không in giá trị:
   ```powershell
   Get-Content backend\.env | Where-Object { $_ -match '^\w+=' } | ForEach-Object { ($_ -split '=')[0] }
   ```
3. **Dung lượng ổ C:.** Cần trống ít nhất khoảng 5GB. Ít hơn thì Remotion dễ lỗi `Failed to fetch .../proxy` (xem mục 7).
   ```powershell
   [math]::Round((Get-PSDrive C).Free/1GB, 1)
   ```
4. **Không chạy hai lần render cùng lúc.** Mọi job đều ghi vào `remotion-video/public/current_job/`; mỗi job xoá sạch thư mục này khi bắt đầu. Trước khi chạy, kiểm tra xem session khác có đang render không. Nếu đang làm trong worktree riêng, worktree đó có `public/current_job/` riêng nên không đụng nhau, nhưng worktree cần có `remotion-video/node_modules` (chạy `npm install` trong đó lần đầu).

## 3. Chạy pipeline

Từ thư mục `backend/`, dùng Python trong venv:

```powershell
Set-Location backend; & .\.venv\Scripts\python.exe -m app.pipeline --template montage --topic "3 câu crush hỏi để thử bạn"
```

- Một video `montage` mất khoảng 10-20 phút: viết kịch bản, Gemini TTS, tải clip Pixabay, cắt sẵn clip về 1080x1920, render. Chạy lệnh ở chế độ nền và chờ thông báo, không ngồi poll.
- Kết quả, với `<jobId>` là 10 ký tự hex in ra trong log:
  - `outputs/<jobId>.mp4`: video cuối.
  - `outputs/<jobId>_script.json`: kịch bản (lưu trước khi tổng hợp giọng).
  - `outputs/<jobId>_credits.txt`: nguồn clip và nhạc nền.

Các tuỳ chọn khác:

| Tuỳ chọn | Dùng khi |
|---|---|
| `--script outputs/<jobId>_script.json` | Render lại từ kịch bản đã có, bỏ qua crawl và LLM. Dùng sau khi sửa tay kịch bản hoặc khi job lỗi giữa chừng. |
| `--mock` / `--mock-file <posts.json>` | Template cần crawl (`news`, `story`, ...) nhưng không có Agent-Reach. |
| bỏ `--template` | Hiện menu chọn template (chỉ dùng khi chạy tay, agent luôn truyền `--template`). |

Giọng đọc và kết quả tìm clip đều được cache (`backend/.cache/`), nên chạy lại với `--script` nhanh hơn nhiều và không tốn thêm lượt TTS.

## 4. Rà soát kịch bản `montage`

Mở `outputs/<jobId>_script.json` và kiểm tra. Nếu sai, sửa tay rồi chạy lại với `--script`.

- **Cấu trúc:** segment 1 có `beat: "hook"`, segment cuối có `beat: "cta"`, có 3 segment `beat: "point"` (mỗi tình huống một segment), có một câu hỏi kéo bình luận ở giữa video.
- **Lời thoại:** `quote` (câu cô gái) và `reply` (câu chàng trai) là lời nói **trực tiếp**, xưng **anh – em** nhất quán, không có "bạn"/"mình". Mỗi `quote`/`reply` phải **chép nguyên văn** từ `narration` của chính segment đó, vì khung chữ hiện lên đúng lúc giọng đọc tới câu này.
- **`media_query`:** 2-3 từ tiếng Anh thông dụng, chủ thể đứng đầu (`woman smiling`, `man texting phone`, `couple cafe`). Cụm từ dài hoặc trừu tượng sẽ ra clip lạc đề (chồn meerkat, tay rửa nước, đám đông). Segment có `quote` nên là cảnh cô gái, segment có `reply` nên là cảnh chàng trai.
- **Nội dung:** lời khuyên lành mạnh, tôn trọng; không thao túng, PUA, nói dối, hay hạ thấp giới nào.

## 5. Kiểm tra video trước khi giao

Agent không xem được video trực tiếp; hãy trích khung hình rồi đọc ảnh:

```powershell
python -I backend\scripts\contact_sheet.py outputs\<jobId>.mp4 <thư mục scratchpad>\sheets --every 1.5
```

Script này cần OpenCV nên chạy bằng Python hệ thống (`python -I`), không phải venv backend. Đọc các file `sheet_NN.jpg` và kiểm tra:

- Hook: tiêu đề vàng, cụm `topicHighlight` tô đỏ, nằm giữa màn hình.
- Phụ đề hiện từng chữ, màu hồng viền trắng, khoảng 3/4 chiều cao.
- Khung trích dẫn trắng (câu cô gái) và khung chat hồng (câu chàng trai) xuất hiện ở các tình huống.
- Clip khớp nội dung từng câu, không bị cắt mất người (clip ngang cắt giữa đôi khi chỉ còn tay hoặc điện thoại).
- Cảnh cuối có nút "Theo dõi" được bấm.

Không nghe được âm thanh: khi báo cáo, nói rõ là chưa nghe thử tiếng.

## 6. Giao video cho người dùng

- Gửi `outputs/<jobId>.mp4` bằng công cụ gửi file và đưa đường dẫn dạng link markdown.
- Tóm tắt: tiêu đề, độ dài, những gì đã kiểm tra, những gì chưa (âm thanh, cảnh bị cắt xấu).
- Video lớn (khoảng 90MB) để **untracked**; GitHub chặn file trên 100MB. Có thể commit `_script.json` và `_credits.txt`.
- Clip Pixabay dùng theo giấy phép Pixabay; file credits giữ nguồn của từng clip.

## 7. Lỗi đã gặp và cách xử lý

| Triệu chứng | Nguyên nhân | Cách xử lý |
|---|---|---|
| Render lỗi ngay khung đầu: `Failed to fetch http://localhost:300x/proxy?...media_N.mp4` | Ổ C: còn ít chỗ, clip Pixabay 2560x1440 quá nặng cho `OffthreadVideo`. | `montage` đã tự cắt sẵn clip (`fit_portrait` trong `media_fetcher.py`). Nếu `news`/`techcards` gặp lỗi này, áp dụng bước tương tự hoặc dọn ổ C:. |
| `ffprobe`/`ffmpeg` không có trong PATH | Máy không cài ffmpeg. | Dùng bản đi kèm Remotion: `remotion-video/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe` (có `crop`, `scale`, `trim`, `libx264`; **không có** `fps`, `tile`, `setsar`, `select`). |
| Bộ lọc ffmpeg báo `No option name near ...` | Dấu phẩy trong biểu thức chưa escape, hoặc dùng bộ lọc không có trong bản đi kèm. | Escape dấu phẩy thành `\,`; bỏ `setsar`. |
| Gọi LLM bị từ chối kết nối | Proxy `gemini-web2api` chưa chạy. | Bật proxy như mục 2. |
| LLM trả kịch bản sai cấu trúc 3 lần | Prompt quá dài hoặc proxy chập chờn. | Chạy lại; nếu vẫn lỗi, đổi `LLM_*` sang Groq theo các dòng mẫu trong `backend/.env`. |
| Edge TTS không trả audio | Lỗi đã biết của giọng vi-VN (rany2/edge-tts#512). | Đã có retry; Gemini TTS là đường chính. Chạy lại với `--script`. |
| `UnicodeEncodeError` khi in tiếng Việt | Console Windows dùng cp1252. | Trong script tạm, gọi `sys.stdout.reconfigure(encoding="utf-8")`. |
| `remotion-video/public/current_job/.gitkeep` bị xoá sau mỗi job | `reset_job_dir` xoá cả thư mục. | `git checkout -- remotion-video/public/current_job/.gitkeep` trước khi commit. |

## 8. Muốn chỉnh giao diện `montage`

| Muốn đổi | File |
|---|---|
| Vị trí các lớp chữ (`HOOK_TOP`, `QUOTE_TOP`, `CHAT_TOP`, `CAPTION_TOP`), zoom, hiệu ứng lóe sáng | `remotion-video/src/MontageComposition.tsx` |
| Phụ đề từng chữ (màu `#FF4F98`, cỡ chữ, thời gian giữ) | `remotion-video/src/components/montage/WordCaption.tsx` |
| Tiêu đề hook, khung trích dẫn, khung chat, nhãn nghiêng, nút theo dõi | `HookTitle.tsx`, `QuoteBox.tsx`, `ChatWindow.tsx`, `TagPops.tsx`, `FollowCta.tsx` cùng thư mục |
| Giọng đọc và phong cách đọc | `MONTAGE_TTS_VOICE`, `MONTAGE_TTS_STYLE`, `MONTAGE_EDGE_VOICE` trong `backend/.env` (mặc định ở `backend/app/config.py`) |
| Prompt, số segment, quy tắc kiểm tra kịch bản | `MONTAGE_PROMPT`, `MIN_SEGMENTS`, `_check_montage` trong `backend/app/services/scriptwriter.py` |
| Cách chọn clip (ưu tiên dọc, xếp theo tag, chỉ quay thật) | `MediaFetcher(prefer_portrait, rank_by_tags)` trong `backend/app/services/media_fetcher.py` |

Sau khi sửa phía Remotion, chạy `npx tsc --noEmit` trong `remotion-video/`. Sau khi sửa phía Python, thử import: `.\.venv\Scripts\python.exe -c "import app.pipeline"` trong `backend/`. Đổi hợp đồng dữ liệu thì sửa đồng thời `backend/app/schemas.py`, `remotion-video/src/types/schema.ts` và mục 4 của `CLAUDE.md`.

## 9. Làm việc chung với session khác

- Nhiều session có thể cùng mở repo này. Trước khi sửa `pipeline.py`, `schemas.py`, `scriptwriter.py`, `schema.ts`, `Composition.tsx`, chạy `git status` để xem có thay đổi chưa commit của người khác không.
- Nếu có, làm trong một git worktree riêng rồi gộp sau. Khi gộp, giữ thay đổi của cả hai bên (thường chỉ là cùng thêm một template vào danh sách).
- Không dùng `git stash` / `git stash pop` trần, vì stash dùng chung giữa các worktree. Nếu buộc phải stash: `git stash push -u -m "<tag riêng>"`, ghi lại SHA, khôi phục bằng `git stash apply <sha>`, rồi drop đúng entry đó.
- Không commit thay đổi của session khác thay họ.
