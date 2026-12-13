"""Turns crawled posts into a segmented Vietnamese narration script.

Calls any OpenAI-compatible /chat/completions endpoint (default Groq; a local gemini-web2api proxy
also works with LLM_JSON_MODE=false). The reply is parsed as JSON and validated, with a retry that
feeds the validation error back.
"""

from __future__ import annotations

import json
import logging
import re
import time

import httpx
from pydantic import BaseModel, ConfigDict, ValidationError

from app.config import LLM_API_KEY, LLM_BASE_URL, LLM_JSON_MODE, LLM_MODEL
from app.schemas import (
    Beat,
    CardType,
    Mood,
    Platform,
    Pose,
    SceneKind,
    Sentiment,
    Setting,
    Speaker,
    Template,
    Winner,
)
from app.services.crawler import RawPost

log = logging.getLogger(__name__)

MAX_ATTEMPTS = 3
RATE_LIMIT_RETRIES = 4
REQUEST_TIMEOUT_SECONDS = 240


class ScriptVersus(BaseModel):
    model_config = ConfigDict(extra="ignore")

    left_label: str = ""
    left_text: str = ""
    right_label: str = ""
    right_text: str = ""
    winner: Winner = ""


class ScriptCard(BaseModel):
    model_config = ConfigDict(extra="ignore")

    type: CardType
    kicker: str = ""
    headline: str = ""
    subline: str = ""
    items: list[str] = []
    versus: ScriptVersus | None = None


class ScriptActor(BaseModel):
    model_config = ConfigDict(extra="ignore")

    pose: Pose = "stand"
    mood: Mood = "neutral"


class ScriptLine(BaseModel):
    model_config = ConfigDict(extra="ignore")

    speaker: Speaker
    text: str


class ScriptScene(BaseModel):
    model_config = ConfigDict(extra="ignore")

    kind: SceneKind = "signal"
    point: int = 0
    point_count: int = 5
    point_title: str = ""
    setting: Setting = "paper"
    boy: ScriptActor | None = None
    girl: ScriptActor | None = None
    bubble: ScriptLine | None = None
    chat: list[ScriptLine] = []
    sticker: str = ""
    tip: str = ""


class ScriptSegment(BaseModel):
    model_config = ConfigDict(extra="ignore")

    platform: Platform = "narrator"
    author_name: str = ""
    author_handle: str = ""
    card_content: str = ""
    likes_count: str = ""
    sentiment: Sentiment = "neutral"
    narration: str
    media_query: str = ""
    card: ScriptCard | None = None  # "techcards" only
    # "montage" only: scene role and the lines drawn over the clip.
    beat: Beat = "normal"
    quote: str = ""
    reply: str = ""
    tags: list[str] = []
    scene: ScriptScene | None = None  # "stickman" only


class Script(BaseModel):
    model_config = ConfigDict(extra="ignore")

    topic_title: str
    topic_highlight: str = ""
    source_label: str = ""
    segments: list[ScriptSegment]


TONE = """Giọng văn: hài hước, lém lỉnh, hay cà khịa nhẹ, kể như đang "hóng drama" với hội bạn thân.
- Dùng tiếng lóng mạng Việt Nam vừa phải (kiểu "hóng", "toang", "u là trời", "cạn lời", "flex", "đỉnh nóc kịch trần") nhưng câu vẫn rõ nghĩa khi nghe.
- Có twist, so sánh bất ngờ, câu châm biếm; nhịp nhanh, câu ngắn.
- Cố tình gài các chi tiết gây tranh cãi để người xem muốn vào bình luận, chọn phe.
- Kết video bằng một câu hỏi khiêu khích người xem bình luận (ví dụ "Nuôi gạch là chữa lành hay chỉ là cô đơn đội lốt trend, bạn đứng về phe nào?").
- Giới hạn: trêu tình huống chứ không bôi nhọ cá nhân; không xúc phạm vùng miền, giới tính, tôn giáo, ngoại hình.
- Chỉ kể những sự việc, nhân vật, số liệu, lời trích có trong dữ liệu crawl; KHÔNG bịa thêm nhân vật hay sự kiện.
  Phần hài nằm ở cách bình luận, so sánh, cà khịa của người kể, không phải ở chi tiết bịa ra."""

OUTPUT_RULES = """Chỉ trả về MỘT object JSON hợp lệ, không markdown, không giải thích, đúng cấu trúc:
{"topic_title": str, "topic_highlight": str, "source_label": str,
"segments": [{"platform": "twitter"|"reddit"|"xiaohongshu"|"youtube"|"narrator",
"author_name": str, "author_handle": str, "card_content": str, "likes_count": str,
"sentiment": "neutral"|"drama"|"healing", "narration": str, "media_query": str}]}
source_label: tên miền của nguồn chính trong dữ liệu, ví dụ "threads.net", "reddit.com", "x.com", "xiaohongshu.com".
narration chỉ là chữ thuần để đọc TTS: không emoji, không hashtag, không ký hiệu, không ngoặc kép, có dấu câu đầy đủ.
narration là lời đọc liền mạch, KHÔNG mở đầu bằng nhãn cấu trúc như "Bối cảnh:", "Chi tiết hài:", "Kết:".
narration phải 100% tiếng Việt đọc được: KHÔNG chữ Hán/Nhật/Hàn, KHÔNG để nguyên câu tiếng Anh (dịch sang tiếng Việt),
không đọc username (thay bằng mô tả như "một cô nàng mê cây cảnh"); tên nền tảng viết theo cách người Việt hay đọc
(Xiaohongshu -> Tiểu Hồng Thư, X/Twitter -> Twitter, Reddit -> Reddit)."""

SOCIAL_PROMPT = f"""Bạn là biên kịch kênh video dọc bình luận drama mạng xã hội bằng tiếng Việt.
Viết lại các bài đăng dưới đây thành kịch bản kể chuyện.

{TONE}

Cấu trúc:
- 5 đến 8 segment. Segment đầu là lời mở gây tò mò (platform "narrator"), segment cuối là câu hỏi kéo bình luận (platform "narrator").
- Các segment giữa trích một bài đăng hoặc bình luận gây tranh cãi nhất: giữ platform, author_name, author_handle, likes_count theo dữ liệu gốc; sentiment "drama" khi gắt, "healing" khi dễ thương.
- card_content: bản dịch tiếng Việt ngắn gọn của bài đăng/bình luận, tối đa 200 ký tự. Với narrator, card_content là một câu chốt.
- narration: lời bình 1-3 câu, cà khịa về bài đăng đó.
- media_query: chuỗi rỗng.
- topic_title: tiêu đề hook ngắn dưới 60 ký tự. topic_highlight: chuỗi rỗng.

{OUTPUT_RULES}"""

NEWS_PROMPT = f"""Bạn là biên tập viên video dọc kiểu "tin tức giải thích" bằng tiếng Việt, nhưng kể theo phong cách bà tám hóng drama.
Dựa trên các bài đăng dưới đây, viết kịch bản đọc khoảng 55-70 giây.
Mạch: hook giật tít -> bối cảnh -> chi tiết hài/khó tin -> phe phản đối hoặc cảnh báo -> cà khịa ý nghĩa xã hội -> câu hỏi kéo bình luận.

{TONE}

Cấu trúc:
- topic_title: tiêu đề giật tít 50-80 ký tự, ví dụ "Vừa nghèo vừa cô đơn, Gen Z Trung Quốc đua nhau 'nuôi' cục gạch".
- topic_highlight: một cụm 2-5 từ CHÉP NGUYÊN VĂN từ topic_title, là phần gây tò mò nhất (sẽ tô màu).
- 10 đến 16 segment, mỗi segment là một cảnh hình ảnh, narration 1-2 câu (khoảng 12-30 từ).
- Segment đầu tiên: narration chính là topic_title.
- Segment cuối: câu hỏi khiêu khích người xem bình luận.
- media_query: 1-3 danh từ TIẾNG ANH chỉ một vật/cảnh cụ thể quay phim được, dùng để tìm stock footage,
  ví dụ "moss brick", "spray bottle", "moldy bread", "subway crowd", "woman smartphone".
  KHÔNG dùng khái niệm trừu tượng hay đồ họa (chart, trend, stress, question mark, illustration), không tên riêng,
  không từ chỉ góc máy (close up, aerial, timelapse).
- platform luôn "narrator"; author_name, author_handle, card_content, likes_count là chuỗi rỗng; sentiment "drama" hoặc "neutral".

{OUTPUT_RULES}"""

STORY_PROMPT = f"""Bạn là người viết truyện cho kênh video dọc kiểu "đọc truyện Threads/Reddit" bằng tiếng Việt:
nền là gameplay, người xem đọc theo từng đoạn chữ hiện ra trong lúc giọng đọc kể.
Dựa trên các bài đăng dưới đây, kể lại thành MỘT câu chuyện ngôi thứ nhất (xưng "tôi" hoặc "mình") như một bài tâm sự viral,
khoảng 50-70 giây đọc.

{TONE}
- Riêng template này được kể ở ngôi thứ nhất và kịch tính hoá cảm xúc, nhưng sự việc vẫn phải bám dữ liệu.

Cấu trúc:
- topic_title: câu mở bài đăng, ngắn như một status Threads (dưới 90 ký tự), gây tò mò, ví dụ "Ngày hôm nay dùng điện thoại đến đây là đủ rồi".
- Segment 1: narration chính là topic_title; author_name là username của người đăng gốc trong dữ liệu (bỏ @, hoặc "an_danh" nếu không có);
  author_handle là tên cộng đồng/chủ đề ngắn (ví dụ "viral", "tâm sự", "drama công sở"); likes_count lấy theo dữ liệu.
- Segment 2 trở đi: mỗi segment là MỘT đoạn văn của câu chuyện, 1-3 câu (15-40 từ), có diễn biến, có twist ở gần cuối.
- 8 đến 14 segment. Segment cuối: một câu chốt kèm câu hỏi hỏi ý kiến người xem.
- platform của mọi segment là "narrator" trừ segment 1 lấy theo nền tảng của bài gốc; card_content để chuỗi rỗng; media_query để chuỗi rỗng.
- topic_highlight: chuỗi rỗng.

{OUTPUT_RULES}"""

TECHCARDS_PROMPT = f"""Bạn là biên tập viên video dọc kiểu "bản tin motion graphics": mỗi cảnh là một tấm thẻ đồ hoạ
(chữ lớn, ảnh minh hoạ, gạch đầu dòng, so sánh) xuất hiện trong lúc giọng đọc bình luận, bằng tiếng Việt.
Dựa trên các bài đăng dưới đây, viết kịch bản khoảng 45-65 giây.

{TONE}

Cấu trúc:
- 7 đến 11 segment, narration 1-2 câu mỗi segment. Mỗi segment có thêm trường "card" mô tả tấm thẻ hiển thị:
  "card": {{"type": "hero"|"media"|"bullets"|"versus"|"quote"|"cta", "kicker": str, "headline": str, "subline": str,
            "items": [str], "versus": {{"left_label": str, "left_text": str, "right_label": str, "right_text": str, "winner": "left"|"right"|""}} hoặc null}}
- Các loại thẻ:
  - "hero": chữ thật lớn. headline 2-6 từ, là con số hoặc ý gây sốc (ví dụ "30 TỆ MỘT NGÀY"); kicker là nhãn nhỏ phía trên (ví dụ "GEN Z TRUNG QUỐC").
  - "media": một ảnh/clip minh hoạ trong khung bo góc. kicker là nhãn dán trên ảnh (2-5 từ); headline 2-5 từ hiện to bên dưới; subline 1 câu ngắn.
    Bắt buộc có media_query: 1-3 danh từ TIẾNG ANH chỉ vật/cảnh cụ thể quay được (ví dụ "office desk", "woman smartphone").
  - "bullets": headline là tiêu đề thẻ (2-5 từ), items gồm 2-4 ý, mỗi ý dưới 40 ký tự.
  - "versus": so sánh hai phe; left/right_label là nhãn nhỏ viết hoa (ví dụ "PHE ỦNG HỘ"), left/right_text 2-6 từ, winner là phe thắng hoặc "".
  - "quote": trích một bài đăng/bình luận trong dữ liệu. headline là câu trích (dịch tiếng Việt, dưới 120 ký tự);
    điền author_name, platform, likes_count của segment theo dữ liệu gốc.
  - "cta": thẻ kêu gọi theo dõi kênh. headline là câu hỏi kéo bình luận (dưới 70 ký tự).
- Segment 1 bắt buộc là "hero"; segment cuối bắt buộc là "cta" và narration chứa câu hỏi. Có ít nhất 2 thẻ "media" và một thẻ "bullets" hoặc "versus".
- Chữ trên thẻ là chữ ngắn để đọc lướt, KHÔNG chép nguyên narration, và luôn bằng tiếng Việt (câu trích tiếng Anh/Trung phải dịch).
  media_query chỉ điền cho thẻ "media", còn lại để chuỗi rỗng.
- topic_title: tiêu đề 40-70 ký tự; topic_highlight: chuỗi rỗng.

{OUTPUT_RULES}
Với template này mỗi segment có thêm trường "card" như mô tả ở trên."""

# Reference: Vietnamese "dating coach" listicle reels -- full-screen stock clips cut every few seconds,
# one word of caption at a time, her line in a quote box, his answer in a pink chat window.
MONTAGE_PROMPT = """Bạn là biên kịch kênh video dọc tiếng Việt về tâm lý tình yêu, giao tiếp và ứng xử, dạng "list N tình huống":
hình là các clip stock (người thật) đổi liên tục, giọng nam đọc như một người anh từng trải đang mách nước cho anh em.
Viết kịch bản khoảng 65-85 giây về chủ đề được giao.

Giọng văn:
- Tự tin, ấm, hơi lém, xưng "bạn"/"anh em"; câu ngắn, nhịp nhanh, có cài cắm bất ngờ để giữ người xem.
- Mỗi tình huống gồm: câu cô ấy nói hoặc hỏi -> cách trả lời SAI hay gặp -> ý nghĩa thật phía sau -> câu trả lời ĐÚNG (lời thoại mẫu của chàng trai) -> vì sao câu đó ăn điểm.
- Lời khuyên lành mạnh: tôn trọng, chân thành, tự tin, hài hước. KHÔNG dạy thao túng, ép buộc, nói dối, PUA;
  không hạ thấp phụ nữ hay đàn ông; không nội dung 18+.
- Lời thoại mẫu phải tự nhiên như người Việt nói ngoài đời, dí dỏm, ngắn (dưới 110 ký tự).
  Trong lời thoại (quote và reply) hai nhân vật xưng hô "anh" - "em" nhất quán, KHÔNG dùng "bạn" hay "mình" trong lời thoại;
  lời dẫn của người kể vẫn gọi người xem là "bạn"/"anh em".
  quote và reply là lời nói TRỰC TIẾP (không viết "nàng hỏi anh có..."), viết hoa chữ đầu, câu hỏi có dấu ?;
  trong narration đặt lời thoại sau dấu hai chấm, ví dụ "Thứ nhất, cô ấy hỏi: Anh có nhiều mối lắm đúng không?".

Cấu trúc (18 đến 26 segment, mỗi segment là MỘT cảnh, narration 1 câu hoặc 2 câu rất ngắn, tối đa 22 từ):
1. Segment 1, beat "hook": câu mở giật gân đọc lên (ví dụ "Con gái mà buột miệng nói 3 câu này, đừng ngây thơ tưởng họ nói đùa nhé.").
2. 1-2 segment đặt cược: vì sao trả lời sai là toang. Có thể điền tags là 1-2 từ phán xét ngắn hiện nghiêng trên màn hình (ví dụ ["Nhạt nhẽo?", "Kém bản lĩnh?"]).
3. Mỗi tình huống (đúng 3 tình huống, trừ khi chủ đề yêu cầu số khác):
   - segment beat "point": narration mở bằng "Thứ nhất,"/"Thứ hai,"/"Và câu thứ ba," rồi đọc câu của cô ấy; quote = câu của cô ấy CHÉP NGUYÊN VĂN từ narration.
   - 1 segment cách trả lời sai (có thể kèm tags), 1 segment giải mã ý nghĩa.
   - segment câu trả lời đúng: narration dẫn vào rồi đọc lời thoại, ví dụ "Hãy tự tin đáp lại, anh thà độc thân chất lượng chứ không yêu bừa cho có.";
     reply = lời thoại của chàng trai CHÉP NGUYÊN VĂN từ narration (không gồm câu dẫn). Có thể chia lời thoại dài thành 2 segment liên tiếp, mỗi segment một reply.
   - 1 segment giải thích vì sao câu đó ăn điểm.
4. Sau tình huống thứ hai: 1 segment hỏi người xem để kéo bình luận (có dấu ?), ví dụ "Anh em đã từng bị hỏi câu này chưa? Bình luận cho tôi biết nhé!".
5. 2 segment tóm lại bài học, câu chốt có vần điệu hoặc đối xứng.
6. Segment cuối, beat "cta": kêu gọi bấm theo dõi kênh để nhận thêm bí kíp.

Các trường:
- topic_title: dòng chữ hook to ở giữa màn hình cảnh đầu, 35-70 ký tự, khác câu đọc, giật tít (ví dụ "Bị hỏi 3 câu này: trả lời sai là vào thẳng friendzone!").
- topic_highlight: cụm 1-4 từ CHÉP NGUYÊN VĂN từ topic_title, phần gây sốc nhất (sẽ tô đỏ), ví dụ "trả lời sai".
- beat: "hook" (chỉ segment 1) | "point" (mở mỗi tình huống) | "cta" (chỉ segment cuối) | "normal".
- quote, reply: chuỗi rỗng nếu segment không có; không thêm ngoặc kép.
- tags: [] nếu không có; tối đa 2 phần tử, mỗi phần tử dưới 16 ký tự. Chỉ dùng ở 2-4 segment trong cả video.
- media_query: 2-3 từ TIẾNG ANH thông dụng (đúng kiểu tag trên Pixabay) mô tả một cảnh quay người thật: chủ thể + hành động hoặc chủ thể + bối cảnh,
  ví dụ "woman smiling", "man texting phone", "couple walking", "man thinking", "woman drinking coffee", "couple cafe".
  Chủ thể luôn là từ đầu tiên: woman, man, girl, boy, couple, friends. Hành động/bối cảnh chọn từ phổ biến (smiling, laughing, texting,
  talking, thinking, walking, hugging, sad, bored, nervous, cafe, park, street, restaurant, sofa); KHÔNG trạng từ (nervously, slowly, carefully).
  Segment có quote thì dùng cảnh cô gái; segment có reply thì dùng cảnh chàng trai; các cảnh khác đa dạng (cặp đôi, hẹn hò, nhắn tin, phản ứng).
  KHÔNG tên riêng, không khái niệm trừu tượng, không từ chỉ góc máy; mỗi segment một media_query khác nhau.

Chỉ trả về MỘT object JSON hợp lệ, không markdown, không giải thích, đúng cấu trúc:
{"topic_title": str, "topic_highlight": str,
"segments": [{"beat": "hook"|"point"|"normal"|"cta", "narration": str, "quote": str, "reply": str, "tags": [str], "media_query": str}]}
narration chỉ là chữ thuần để đọc TTS: không emoji, không hashtag, không ký hiệu, không ngoặc kép, có dấu câu đầy đủ, 100% tiếng Việt
(từ mượn quen thuộc như friendzone, crush, test vẫn được)."""

STICKMAN_PROMPT = f"""Bạn là biên kịch kênh video dọc hoạt hình người que (stickman) kiểu "list N câu/N tín hiệu"
về tâm lý, tình cảm, kỹ năng sống, bằng tiếng Việt. Người dẫn là một chị gái ấm áp, hơi tinh nghịch, nói với người xem
như với em trai/em gái. Mỗi cảnh là một khung hình minh hoạ với hai nhân vật người que (một bạn nam, một bạn nữ).
Dựa trên các bài đăng dưới đây (hoặc chủ đề gợi ý nếu dữ liệu ít), viết kịch bản khoảng 60-90 giây.

Giọng văn: gần gũi, hài nhẹ, có ví dụ đời thường cụ thể; lời khuyên lành mạnh, tôn trọng cả hai phía
(không thao túng, không "chiêu cua gái", không quy chụp giới tính; nhắc rằng mỗi người mỗi khác).

Cấu trúc:
- Chọn N = 3 đến 5 ý (point). Segment 1 là hook (kind "hook", point 0), nhắc trước một ý gây tò mò ("câu số 4 dễ trượt nhất").
- Mỗi ý gồm 2 segment: kind "signal" (nêu câu nói/tín hiệu và ý thật phía sau) rồi kind "tip" (nên làm gì, kèm ví dụ câu nói cụ thể).
  Cả hai segment của một ý có cùng point (1..N), cùng point_title và cùng setting.
- Có thể thêm 1 segment kind "tip" point 0 tóm lại. Segment cuối kind "cta", point 0: hỏi người xem câu số mấy + mời theo dõi kênh; narration có dấu ?.
- 9 đến 14 segment, narration 1-3 câu mỗi segment. narration của segment signal mở đầu bằng "Câu một:", "Câu hai:"... rồi câu nói.
- Mỗi segment có trường "scene":
  {{"kind": "hook"|"signal"|"tip"|"cta", "point": int, "point_count": N, "point_title": str,
    "setting": "paper"|"bedroom"|"cafe"|"park"|"street_night"|"sunset",
    "boy": {{"pose": P, "mood": M}} hoặc null, "girl": {{"pose": P, "mood": M}} hoặc null,
    "bubble": {{"speaker": "boy"|"girl", "text": str}} hoặc null,
    "chat": [{{"speaker": "boy"|"girl", "text": str}}], "sticker": str, "tip": str}}
  P là một trong: stand, wave, phone, think, talk, shrug, cheer, slump, point, cross, heart.
  M là một trong: happy, neutral, sad, surprised, shy, annoyed, love, nervous.
- point_title: câu nói/tín hiệu ngắn trong ngoặc kép, dưới 34 ký tự, ví dụ "“Sao cũng được”". Hook và cta để "".
- setting: mỗi ý một bối cảnh khác nhau; hook/cta thường "paper" hoặc "bedroom".
- chat: 0-4 tin nhắn ngắn (dưới 40 ký tự) mô phỏng đoạn chat điện thoại; khi có chat thì bubble là null, tip là "".
- bubble: lời thoại ngắn (dưới 60 ký tự) của một nhân vật. tip: lời khuyên chữ ngắn (dưới 80 ký tự), chỉ có ở kind "tip".
- sticker: nhãn dán 2-5 từ, ví dụ "Bẫy kinh điển", "Tín hiệu xanh"; có thể "".
- Chữ trên màn hình là chữ ngắn để đọc lướt, KHÔNG chép nguyên narration.
- topic_title: tiêu đề 30-60 ký tự hiện ở hook; topic_highlight: cụm 1-4 từ CHÉP NGUYÊN VĂN từ topic_title (tô đậm); source_label: "".
- platform luôn "narrator"; author_name, author_handle, card_content, likes_count, media_query là chuỗi rỗng.

{OUTPUT_RULES}
Với template này mỗi segment có thêm trường "scene" như mô tả ở trên."""

PROMPTS: dict[str, str] = {
    "social": SOCIAL_PROMPT,
    "news": NEWS_PROMPT,
    "story": STORY_PROMPT,
    "techcards": TECHCARDS_PROMPT,
    "montage": MONTAGE_PROMPT,
    "stickman": STICKMAN_PROMPT,
}


def write_script(posts: list[RawPost], template: Template, topic_hint: str = "") -> Script:
    system = PROMPTS[template]
    if posts:
        payload = json.dumps([p.model_dump() for p in posts], ensure_ascii=False, indent=2)
        user = f"Chủ đề gợi ý: {topic_hint or '(tự chọn từ dữ liệu)'}\n\nDữ liệu crawl:\n{payload}"
    else:
        # "montage" writes advice from the topic alone; nothing is crawled.
        user = f"Chủ đề: {topic_hint}"
    base = [
        {"role": "system", "content": system},
        {"role": "user", "content": user},
    ]
    messages = base

    def ask_to_fix(reply: str, feedback: str) -> list[dict]:
        # Only the latest attempt is resent, keeping requests small for per-minute token limits.
        return [*base, {"role": "assistant", "content": reply}, {"role": "user", "content": feedback}]

    with httpx.Client(base_url=LLM_BASE_URL, timeout=REQUEST_TIMEOUT_SECONDS) as client:
        for attempt in range(1, MAX_ATTEMPTS + 1):
            try:
                reply = _chat(client, messages)
            except httpx.HTTPStatusError as exc:
                # Groq answers 400 json_validate_failed when the model emits broken JSON in JSON mode.
                if exc.response.status_code != 400 or attempt == MAX_ATTEMPTS:
                    raise
                log.warning("Script attempt %d rejected by API: %s", attempt, exc.response.text[:300])
                continue
            try:
                script = Script.model_validate_json(_extract_json(reply))
            except (ValidationError, ValueError) as exc:
                log.warning("Script attempt %d invalid: %s", attempt, exc)
                messages = ask_to_fix(reply, f"JSON không hợp lệ: {exc}. Trả lại toàn bộ JSON đã sửa, không kèm gì khác.")
                continue
            if template != "montage":  # montage lines legitimately read "Hãy đáp lại: ..."
                _strip_labels(script)
            problems = _check(script, template)
            if problems and attempt < MAX_ATTEMPTS:
                log.warning("Script attempt %d rejected: %s", attempt, "; ".join(problems))
                messages = ask_to_fix(reply, "Kịch bản chưa đạt: " + "; ".join(problems) + ". Viết lại toàn bộ JSON, không kèm gì khác.")
                continue
            if script.topic_highlight not in script.topic_title:
                script.topic_highlight = ""
            return script
    raise RuntimeError(f"LLM did not return a valid script after {MAX_ATTEMPTS} attempts")


# "Bối cảnh: ...", "Chi tiết hài: ..." -- section names the model sometimes reads out.
LEADING_LABEL = re.compile(r"^\s*[^\s:,.!?]+(?:\s+[^\s:,.!?]+){0,3}\s*:\s+")


def _strip_labels(script: Script) -> None:
    for seg in script.segments[1:]:  # segment 1 reads the title verbatim
        seg.narration = LEADING_LABEL.sub("", seg.narration, count=1)


MIN_SEGMENTS = {"news": 10, "story": 8, "techcards": 7, "social": 5, "montage": 16, "stickman": 8}


def _squash(text: str) -> str:
    return " ".join(re.sub(r"[^\w\s]", " ", text.lower()).split())


def _check_montage(script: Script) -> list[str]:
    problems = []
    segs = script.segments
    if segs[0].beat != "hook":
        problems.append('segment 1 phải có beat "hook"')
    if segs[-1].beat != "cta":
        problems.append('segment cuối phải có beat "cta"')
    if sum(s.beat == "point" for s in segs) < 2:
        problems.append('cần ít nhất 2 segment beat "point" (mỗi tình huống một segment)')
    if sum(bool(s.reply) for s in segs) < 2:
        problems.append("cần ít nhất 2 segment có reply (lời thoại mẫu của chàng trai)")
    if not any("?" in s.narration for s in segs[1:]):
        problems.append("cần một segment hỏi người xem để kéo bình luận (có dấu ?)")
    if not script.topic_highlight or script.topic_highlight not in script.topic_title:
        problems.append("topic_highlight phải là một cụm 1-4 từ chép nguyên văn từ topic_title")
    for i, s in enumerate(segs, start=1):
        for field in ("quote", "reply"):
            line = getattr(s, field)
            if line and _squash(line) not in _squash(s.narration):
                problems.append(f"segment {i}: {field} phải chép nguyên văn một đoạn trong narration của chính segment đó")
        if not s.media_query:
            problems.append(f"segment {i}: thiếu media_query")
    return problems


def _check(script: Script, template: Template) -> list[str]:
    problems = []
    segs = script.segments
    if len(segs) < MIN_SEGMENTS[template]:
        problems.append(f"cần ít nhất {MIN_SEGMENTS[template]} segment, hiện có {len(segs)}")
    if template == "montage":
        return problems + (_check_montage(script) if segs else [])
    if template == "news" and (not script.topic_highlight or script.topic_highlight not in script.topic_title):
        problems.append("topic_highlight phải là một cụm 2-5 từ chép nguyên văn từ topic_title")
    if segs and "?" not in segs[-1].narration:
        problems.append("segment cuối phải chứa một câu hỏi kéo bình luận (có dấu ?)")
    if template == "techcards" and segs:
        if any(s.card is None for s in segs):
            problems.append("mọi segment phải có trường card")
        else:
            if segs[0].card.type != "hero":
                problems.append('segment 1 phải là card "hero"')
            if segs[-1].card.type != "cta":
                problems.append('segment cuối phải là card "cta"')
            if any(s.card.type == "media" and not s.media_query for s in segs):
                problems.append('card "media" phải có media_query')
            if any(s.card.type == "versus" and not s.card.versus for s in segs):
                problems.append('card "versus" phải có trường versus')
    if template == "stickman" and segs:
        if any(s.scene is None for s in segs):
            problems.append("mọi segment phải có trường scene")
        else:
            if segs[0].scene.kind != "hook":
                problems.append('segment 1 phải là scene kind "hook"')
            if segs[-1].scene.kind != "cta":
                problems.append('segment cuối phải là scene kind "cta"')
            if not any(s.scene.kind == "tip" and s.scene.tip for s in segs):
                problems.append('cần ít nhất một scene kind "tip" có trường tip')
    return problems


def _chat(client: httpx.Client, messages: list[dict]) -> str:
    if not LLM_API_KEY:
        raise RuntimeError("LLM_API_KEY is not set (backend/.env)")
    body: dict = {"model": LLM_MODEL, "messages": messages, "stream": False}
    if LLM_JSON_MODE:
        body["response_format"] = {"type": "json_object"}
    for _ in range(RATE_LIMIT_RETRIES):
        resp = client.post("/chat/completions", headers={"Authorization": f"Bearer {LLM_API_KEY}"}, json=body)
        if resp.status_code != 429:
            break
        # Free tiers (e.g. Groq) cap tokens per minute; wait as long as the API asks.
        wait = min(float(resp.headers.get("retry-after", 20)), 90)
        log.warning("LLM rate limited, waiting %.0fs", wait)
        time.sleep(wait)
    resp.raise_for_status()
    content = resp.json()["choices"][0]["message"].get("content")
    if not content:
        raise RuntimeError(f"{LLM_BASE_URL} returned an empty reply")
    return content


def _extract_json(text: str) -> str:
    fenced = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, re.DOTALL)
    if fenced:
        return fenced.group(1)
    start, end = text.find("{"), text.rfind("}")
    if start < 0 or end <= start:
        raise ValueError("no JSON object in reply")
    return text[start:end + 1]
