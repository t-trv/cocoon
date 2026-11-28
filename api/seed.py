"""Seed dữ liệu mẫu (chạy lại an toàn): python seed.py
Ảnh mẫu ở seed_images/{products,posts}/<slug>.jpg được upload lên MinIO, DB lưu URL MinIO.
"""
import zlib
from datetime import datetime, timedelta, timezone
from pathlib import Path

from sqlalchemy import select

from app.db import SessionLocal
from app.models import Category, Post, Product, Promotion
from app.storage import ensure_bucket, upload_bytes

IMAGES = Path(__file__).parent / "seed_images"


def upload_seed_image(folder: str, slug: str) -> str:
    return upload_bytes((IMAGES / folder / f"{slug}.jpg").read_bytes(), f"{folder}/{slug}.jpg", "image/jpeg")

CATEGORIES = {
    "duong-da": "Dưỡng da",
    "tam-va-duong-the": "Tắm và dưỡng thể",
    "cham-soc-toc": "Chăm sóc tóc",
    "duong-moi": "Dưỡng môi",
    "combo": "Combo",
}


def pct(original: int, sale: int) -> float:
    """% giảm để giá bán (làm tròn nghìn) đúng bằng `sale`."""
    return round((1 - sale / original) * 100, 1)


# key -> (tên chương trình, % giảm)
PROMOS = {
    "yearend": ("Ưu đãi cuối năm giảm 20%", 20),
    "bf-sen": ("Black Friday – Combo 2 nước tẩy trang sen Hậu Giang", pct(598_000, 329_000)),
    "bf-bidao": ("Black Friday – Combo 2 nước tẩy trang bí đao", pct(598_000, 349_000)),
    "bf-nghe": ("Black Friday – Combo 2 mặt nạ nghệ Hưng Yên", pct(304_000, 189_000)),
    "bf-buoi": ("Black Friday – Combo 2 nước dưỡng tóc bưởi", pct(324_000, 199_000)),
    "bf-cafe": ("Black Friday – Combo cà phê Đắk Lắk", pct(251_000, 159_000)),
    "bf-toc": ("Black Friday – Combo gội và tắm hương bưởi", pct(629_000, 419_000)),
    "sunscreen": ("Combo chống nắng và tẩy trang giảm sâu", pct(748_000, 429_000)),
}

# (slug, tên, category, giá VND, mô tả, key khuyến mãi)
PRODUCTS = [
    # --- dưỡng da
    ("nuoc-tay-trang-bi-dao-500ml", "Nước tẩy trang bí đao 500ml", "duong-da", 299_000,
     "Làm sạch lớp trang điểm, bụi bẩn và dầu thừa nhưng vẫn giữ ẩm cho da.", None),
    ("nuoc-tay-trang-sen-hau-giang-500ml", "Nước tẩy trang sen Hậu Giang 500ml", "duong-da", 299_000,
     "Dành cho da rất nhạy cảm, làm sạch hiệu quả và duy trì độ ẩm tự nhiên.", None),
    ("nuoc-tay-trang-hoa-hong-500ml", "Nước tẩy trang hoa hồng 500ml", "duong-da", 275_000,
     "Làm sạch dịu nhẹ với chiết xuất hoa hồng, để lại làn da mềm mại.", None),
    ("dau-tay-trang-hoa-hong-310ml", "Dầu tẩy trang hoa hồng 310ml", "duong-da", 245_000,
     "Hòa tan lớp trang điểm chống nước, thấm nhanh và không gây khô da.", None),
    ("gel-bi-dao-rua-mat-310ml", "Gel bí đao rửa mặt 310ml", "duong-da", 165_000,
     "Gel rửa mặt chiết xuất bí đao giúp làm sạch dịu nhẹ, kiểm soát dầu và hỗ trợ giảm mụn.", "yearend"),
    ("gel-rua-mat-ca-phe-dak-lak-150ml", "Gel rửa mặt cà phê Đắk Lắk 150ml", "duong-da", 149_000,
     "Làm sạch sâu và đánh thức làn da với hạt cà phê Đắk Lắk.", None),
    ("ca-phe-dak-lak-lam-sach-da-chet-mat-150ml", "Cà phê Đắk Lắk làm sạch da chết mặt 150ml", "duong-da", 135_000,
     "Tẩy da chết dịu nhẹ, giúp da mịn màng và sáng đều màu.", None),
    ("nuoc-can-bang-bi-dao-140ml", "Nước cân bằng bí đao 140ml", "duong-da", 185_000,
     "Cân bằng độ ẩm, se khít lỗ chân lông và làm dịu da dầu mụn.", None),
    ("nuoc-can-bang-nghe-hung-yen-140ml", "Nước cân bằng nghệ Hưng Yên 140ml", "duong-da", 185_000,
     "Làm dịu da, hỗ trợ dưỡng sáng và đều màu da với chiết xuất nghệ.", None),
    ("tinh-chat-hoa-hong-30ml", "Tinh chất hoa hồng 30ml", "duong-da", 285_000,
     "Cấp ẩm, làm dịu và giúp da căng mịn với chiết xuất hoa hồng.", None),
    ("tinh-chat-bi-dao-n7-30ml", "Tinh chất bí đao N7 30ml", "duong-da", 325_000,
     "Serum bí đao giúp giảm mụn, se khít lỗ chân lông và làm đều màu da.", None),
    ("tinh-chat-nghe-hung-yen-30ml", "Tinh chất nghệ Hưng Yên 30ml", "duong-da", 325_000,
     "Serum nghệ giúp làm mờ vết thâm, dưỡng da sáng đều màu.", None),
    ("thach-bi-dao-100ml", "Thạch bí đao 100ml", "duong-da", 245_000,
     "Kem dưỡng dạng thạch cấp ẩm nhẹ nhàng, giảm dầu cho da mụn.", None),
    ("thach-hoa-hong-duong-am-100ml", "Thạch hoa hồng dưỡng ẩm 100ml", "duong-da", 255_000,
     "Cấp ẩm sâu, giúp da mềm mịn với nước hoa hồng hữu cơ.", None),
    ("mat-na-bi-dao-100ml", "Mặt nạ bí đao 100ml", "duong-da", 175_000,
     "Mặt nạ đất sét bí đao giúp làm sạch sâu và giảm dầu thừa.", None),
    ("mat-na-nghe-hung-yen-100ml", "Mặt nạ nghệ Hưng Yên 100ml", "duong-da", 152_000,
     "Mặt nạ nghệ giúp làm sáng da, mờ thâm và cấp ẩm.", None),
    ("sua-chong-nang-sen-hau-giang-50ml", "Sữa chống nắng sen Hậu Giang 50ml", "duong-da", 295_000,
     "Chống nắng phổ rộng, nâng tông nhẹ, phù hợp da nhạy cảm.", None),
    # --- tắm và dưỡng thể
    ("gel-tam-nghe-hung-yen-500ml", "Gel tắm nghệ Hưng Yên 500ml", "tam-va-duong-the", 245_000,
     "Làm sạch cơ thể, loại bỏ tế bào chết dịu nhẹ, hỗ trợ dưỡng sáng da và ngăn ngừa oxy hóa.", "yearend"),
    ("ca-phe-dak-lak-tay-te-bao-chet-body-200ml", "Cà phê Đắk Lắk làm sạch da chết cơ thể 200ml", "tam-va-duong-the", 135_000,
     "Tẩy da chết cơ thể với hạt cà phê Đắk Lắk, giúp da mềm mịn.", None),
    ("bo-duong-the-ca-phe-dak-lak-200ml", "Bơ dưỡng thể cà phê Đắk Lắk 200ml", "tam-va-duong-the", 195_000,
     "Kết cấu bơ mịn, dưỡng ẩm sâu và làm săn chắc da cơ thể.", None),
    ("tui-refill-gel-bi-dao-rua-mat-500ml", "Túi refill gel bí đao rửa mặt 500ml", "tam-va-duong-the", 220_000,
     "Túi refill tiết kiệm, giảm rác thải nhựa, dùng để đổ lại chai gel bí đao.", None),
    # --- chăm sóc tóc
    ("nuoc-duong-toc-tinh-dau-buoi-140ml", "Nước dưỡng tóc tinh dầu bưởi 140ml", "cham-soc-toc", 162_000,
     "Giúp tóc chắc khỏe, giảm gãy rụng với tinh dầu vỏ bưởi.", None),
    ("dau-goi-bo-ket-500ml", "Dầu gội bồ kết 500ml", "cham-soc-toc", 195_000,
     "Làm sạch dịu nhẹ, giữ độ ẩm cho tóc và da đầu.", None),
    ("dau-goi-buoi-310ml", "Dầu gội bưởi 310ml", "cham-soc-toc", 175_000,
     "Công thức không sulfate với tinh dầu bưởi, làm sạch và giảm gãy rụng.", None),
    # --- dưỡng môi
    ("son-duong-moi-dau-dua-5g", "Son dưỡng môi dầu dừa Bến Tre 5g", "duong-moi", 75_000,
     "Dưỡng ẩm, làm mềm môi khô nứt với dầu dừa Bến Tre.", None),
    # --- combo
    ("combo-chong-nang-tay-trang", "Combo sữa chống nắng và nước tẩy trang bí đao", "combo", 748_000,
     "Bộ đôi chống nắng ban ngày, làm sạch ban đêm.", "sunscreen"),
    ("combo-2-nuoc-tay-trang-sen-hau-giang", "Combo 2 nước tẩy trang sen Hậu Giang", "combo", 598_000,
     "Đại tiệc Black Friday: mua combo 2 chai nước tẩy trang sen Hậu Giang giá ưu đãi.", "bf-sen"),
    ("combo-2-nuoc-tay-trang-bi-dao", "Combo 2 nước tẩy trang bí đao", "combo", 598_000,
     "Đại tiệc Black Friday: mua combo 2 chai nước tẩy trang bí đao giá ưu đãi.", "bf-bidao"),
    ("combo-2-mat-na-nghe-hung-yen", "Combo 2 mặt nạ nghệ Hưng Yên", "combo", 304_000,
     "Đại tiệc Black Friday: mua combo 2 hũ mặt nạ nghệ Hưng Yên giá ưu đãi.", "bf-nghe"),
    ("combo-2-nuoc-duong-toc-buoi", "Combo 2 nước dưỡng tóc tinh dầu bưởi", "combo", 324_000,
     "Đại tiệc Black Friday: mua combo 2 chai nước dưỡng tóc tinh dầu bưởi giá ưu đãi.", "bf-buoi"),
    ("combo-ca-phe-dak-lak-va-tui-refill", "Combo cà phê Đắk Lắk và túi refill", "combo", 251_000,
     "Đại tiệc Black Friday: hũ tẩy da chết cà phê Đắk Lắk kèm túi refill giá ưu đãi.", "bf-cafe"),
    ("combo-goi-va-tam-huong-buoi", "Combo gội và tắm hương bưởi", "combo", 629_000,
     "Đại tiệc Black Friday: combo chăm sóc tóc và cơ thể giá ưu đãi.", "bf-toc"),
]

# Nội dung chi tiết mẫu theo nhóm (văn bản minh hoạ do dự án tự viết, không phải nội dung chính thức của hãng)
DETAIL_BY_CATEGORY = {
    "duong-da": dict(
        tags=["thuần chay", "không chứa cồn", "không paraben"],
        suitable_for="Mọi loại da, kể cả da nhạy cảm",
        ideal_for=["Làn da cần làm sạch và cấp ẩm dịu nhẹ mỗi ngày", "Người ưu tiên mỹ phẩm thuần chay, thân thiện môi trường"],
        benefits=["Làm sạch nhẹ nhàng mà không gây khô căng", "Giữ độ ẩm tự nhiên cho da", "Giúp da mềm mịn, thông thoáng"],
        usage="Dùng sau bước làm sạch, lấy một lượng vừa đủ thoa đều lên mặt và cổ, massage nhẹ nhàng cho đến khi thấm. Dùng sáng và tối.",
        amount="Một lượng vừa đủ cho toàn khuôn mặt", texture="Mỏng nhẹ, dễ thẩm thấu", scent="Hương thảo mộc dịu nhẹ"),
    "tam-va-duong-the": dict(
        tags=["thuần chay", "không paraben"],
        suitable_for="Mọi loại da cơ thể",
        ideal_for=["Làn da cơ thể cần làm sạch và dưỡng mềm", "Người thích sản phẩm tiết kiệm, ít rác thải nhựa"],
        benefits=["Làm sạch cơ thể dịu nhẹ", "Hỗ trợ da mềm mịn, đều màu", "Để lại cảm giác thoải mái sau khi dùng"],
        usage="Làm ướt da, lấy một lượng vừa đủ massage toàn thân theo chuyển động tròn, sau đó tắm lại với nước sạch.",
        amount="Một lượng vừa đủ cho toàn thân", texture="Mịn, dễ tán", scent="Hương tự nhiên dễ chịu"),
    "cham-soc-toc": dict(
        tags=["thuần chay", "không paraben"],
        suitable_for="Mọi loại tóc và da đầu",
        ideal_for=["Tóc yếu, dễ gãy rụng cần được nuôi dưỡng", "Da đầu nhạy cảm cần làm sạch dịu nhẹ"],
        benefits=["Làm sạch tóc và da đầu nhẹ nhàng", "Hỗ trợ tóc chắc khỏe, giảm gãy rụng", "Giữ tóc mềm mượt tự nhiên"],
        usage="Thoa lên tóc và da đầu, massage nhẹ nhàng rồi xả sạch với nước. Dùng đều đặn để có kết quả tốt nhất.",
        amount="Một lượng vừa đủ cho toàn bộ mái tóc", texture="Lỏng nhẹ, dễ lên bọt", scent="Hương thảo mộc tươi mát"),
    "duong-moi": dict(
        tags=["thuần chay", "không paraben"],
        suitable_for="Môi khô, dễ nứt nẻ",
        ideal_for=["Đôi môi khô cần được nuôi dưỡng thường xuyên"],
        benefits=["Dưỡng ẩm và làm mềm môi", "Hỗ trợ giảm tình trạng khô nứt"],
        usage="Thoa lên môi bất cứ khi nào cần, đặc biệt trước khi ngủ hoặc trước khi tô son.",
        amount="Một lớp mỏng", texture="Mềm, trơn mượt", scent="Hương dừa nhẹ"),
    "combo": dict(
        tags=["thuần chay", "ưu đãi combo"],
        suitable_for="Xem chi tiết từng sản phẩm trong combo",
        ideal_for=["Người muốn dùng trọn bộ với mức giá tiết kiệm hơn mua lẻ"],
        benefits=["Mua trọn bộ giá ưu đãi", "Tiện lợi, phù hợp làm quà tặng"],
        usage="Sử dụng từng sản phẩm trong combo theo hướng dẫn riêng in trên bao bì.",
        amount="Theo từng sản phẩm", texture="Theo từng sản phẩm", scent="Theo từng sản phẩm"),
}

# từ khoá trong slug -> (tên thành phần, mô tả mẫu)
INGREDIENTS = {
    "bi-dao": ("Bí đao", "Thành phần quen thuộc giúp làm dịu, kiểm soát dầu và làm thông thoáng da."),
    "sen": ("Sen Hậu Giang", "Chiết xuất sen giúp làm dịu và cấp ẩm cho làn da nhạy cảm."),
    "hoa-hong": ("Hoa hồng", "Giúp cấp ẩm, làm mềm và mang lại hương thơm nhẹ nhàng."),
    "nghe": ("Nghệ Hưng Yên", "Giúp làm sáng và làm dịu da, hỗ trợ da trông đều màu hơn."),
    "ca-phe": ("Cà phê Đắk Lắk", "Hạt cà phê giúp loại bỏ tế bào chết nhẹ nhàng, để da mịn màng."),
    "buoi": ("Tinh dầu vỏ bưởi", "Giúp nuôi dưỡng tóc chắc khỏe và mang lại hương thơm dễ chịu."),
    "bo-ket": ("Bồ kết", "Nguyên liệu truyền thống giúp làm sạch dịu nhẹ cho tóc và da đầu."),
    "dua": ("Dầu dừa Bến Tre", "Dưỡng ẩm sâu, làm mềm da và môi."),
}

GALLERY_EXTRAS = {"thach-bi-dao-100ml", "mat-na-bi-dao-100ml", "thach-hoa-hong-duong-am-100ml"}  # có seed_images/products/<slug>-2.jpg


def build_details(slug: str, name: str, cat: str, desc: str) -> dict:
    d = dict(DETAIL_BY_CATEGORY[cat])
    ings = [{"name": n, "description": t} for k, (n, t) in INGREDIENTS.items() if k in slug]
    d["ingredients"] = ings
    d["key_ingredients"] = ", ".join(i["name"] for i in ings)
    d["story"] = f"{desc}\n\n{name} thuộc dòng sản phẩm thuần chay, lấy cảm hứng từ nguyên liệu bản địa Việt Nam."
    d["note"] = "Chỉ dùng ngoài da. Tránh tiếp xúc với mắt. Ngừng sử dụng nếu thấy kích ứng."
    d["origin"] = "Việt Nam"
    return d


# Bài viết mẫu (Markdown) do dự án tự viết để minh hoạ; {img1}, {img2}... là ảnh phụ <slug>-N.jpg
POSTS = [
    ("cocoon-da-co-mat-tai-nhat-ban", "Cocoon đã có mặt tại Nhật Bản",
     "Thương hiệu mỹ phẩm thuần chay Việt Nam chính thức vươn ra thị trường Nhật Bản.", 2,
     """Việc đưa sản phẩm ra thị trường Nhật Bản là một cột mốc đáng nhớ đối với một thương hiệu mỹ phẩm Việt Nam. Đây là thị trường nổi tiếng với tiêu chuẩn khắt khe về chất lượng và sự tỉ mỉ trong từng chi tiết.

![Cocoon tại Nhật Bản]({img1})

## Vì sao là Nhật Bản?

Người tiêu dùng Nhật Bản quan tâm sâu sắc đến thành phần, nguồn gốc và quy trình sản xuất. Điều này gặp gỡ với định hướng của Cocoon: dùng nguyên liệu bản địa, công thức thuần chay và không thử nghiệm trên động vật.

- **Thuần chay**: không sử dụng thành phần có nguồn gốc từ động vật.
- **Nguyên liệu bản địa**: bí đao, nghệ, cà phê, hoa hồng, bưởi... được trồng tại Việt Nam.
- **Bao bì thân thiện**: ưu tiên túi refill và vật liệu có thể tái chế.

## Những sản phẩm được giới thiệu

Bộ sản phẩm đầu tiên tập trung vào các dòng làm sạch và dưỡng ẩm quen thuộc, phù hợp với thói quen chăm sóc da nhiều bước của người Nhật.

![Một số sản phẩm Cocoon]({img2})

### Làm sạch dịu nhẹ

Nước tẩy trang và gel rửa mặt với chiết xuất thực vật giúp làm sạch mà vẫn giữ độ ẩm tự nhiên cho da.

### Dưỡng ẩm và làm dịu

Tinh chất và thạch dưỡng cung cấp độ ẩm nhẹ nhàng, không gây bết dính.

## Hành trình phía trước

> Mỗi thị trường mới là một lời nhắc rằng chất lượng phải đến từ những điều nhỏ nhất.

Đội ngũ sẽ tiếp tục lắng nghe phản hồi của khách hàng để hoàn thiện sản phẩm. Bạn có thể xem toàn bộ [các sản phẩm tại đây](/san-pham)."""),
    ("chuong-trinh-thu-hoi-vo-chai-doi-tui-xanh", "Chương trình thu hồi vỏ chai đổi túi xanh",
     "Mang vỏ chai rỗng đến cửa hàng để tái chế và nhận quà từ Cocoon.", 2,
     """Mỗi năm có rất nhiều vỏ chai, hũ mỹ phẩm bị bỏ đi sau khi dùng hết. Chương trình thu hồi vỏ chai ra đời để những vỏ chai ấy có cơ hội được tái chế thay vì thành rác thải.

![Chương trình thu hồi vỏ chai]({img1})

## Chương trình hoạt động như thế nào?

1. Dùng hết sản phẩm và rửa sạch, để khô vỏ chai hoặc hũ.
2. Mang vỏ rỗng đến cửa hàng tham gia chương trình.
3. Nhân viên kiểm tra, ghi nhận số lượng vỏ bạn mang đến.
4. Nhận quà tặng tương ứng, ví dụ một chiếc túi xanh tiện dụng.

## Loại vỏ nào được nhận?

- Chai, hũ nhựa và thuỷ tinh của sản phẩm chăm sóc cá nhân.
- Nắp bơm, nắp vặn còn nguyên vẹn.
- Vỏ đã được làm sạch, không còn chất lỏng bên trong.

Những vật dụng như hộp giấy bẩn hoặc vỏ bị vỡ có thể không đủ điều kiện tái chế, vì vậy hãy hỏi nhân viên nếu bạn chưa chắc chắn.

![Túi xanh sẵn sàng cho hành trình]({img2})

## Vì sao việc nhỏ lại quan trọng?

Khi nhiều người cùng làm một việc nhỏ, tác động sẽ trở nên rõ rệt. Phân loại và mang vỏ chai đi tái chế chỉ mất thêm vài phút nhưng giúp giảm lượng rác thải ra môi trường.

> Sống xanh không cần bắt đầu bằng điều lớn lao, chỉ cần bắt đầu.

Hãy tham gia cùng chúng tôi và chia sẻ chương trình với bạn bè. Xem thêm cách [tích điểm sống xanh online](/bai-viet/diem-xanh-online)."""),
    ("chuong-trinh-bao-ton-rua-bien-con-dao", "Chương trình bảo tồn rùa biển tại Côn Đảo",
     "Cocoon đồng hành cùng các hoạt động bảo vệ rùa biển và hệ sinh thái biển.", 2,
     """Côn Đảo là một trong những nơi rùa biển lên bãi đẻ trứng, và cũng là nơi cần được bảo vệ cẩn trọng. Chương trình này lấy cảm hứng từ mong muốn giữ cho biển sạch và giữ cho rùa biển có nơi sinh sống an toàn.

![Biển và thiên nhiên Côn Đảo]({img1})

## Rùa biển đang đối mặt với điều gì?

- Rác thải nhựa trôi ra biển bị nhầm là thức ăn.
- Bãi đẻ bị thu hẹp do hoạt động của con người.
- Ánh sáng nhân tạo làm rùa con lạc hướng khi ra biển.

## Các hoạt động của chương trình

### Dọn bãi biển

Tình nguyện viên cùng thu gom rác trên bãi biển, phân loại và đưa đi xử lý.

### Bảo vệ ổ trứng

Đội ngũ chuyên môn theo dõi các ổ trứng, giúp rùa con có cơ hội ra biển an toàn.

### Truyền thông cộng đồng

Giới thiệu cho du khách và người dân cách hành xử thân thiện với biển: hạn chế nhựa dùng một lần, không xả rác và tôn trọng mùa sinh sản của rùa.

![Thương hiệu và thiên nhiên]({img2})

## Bạn có thể làm gì?

1. Giảm nhựa dùng một lần trong sinh hoạt hằng ngày.
2. Ưu tiên sản phẩm refill để hạn chế bao bì.
3. Chia sẻ thông tin để nhiều người biết đến chương trình.

Mỗi hành động nhỏ đều góp phần giữ gìn đại dương. Bạn có thể bắt đầu bằng việc chọn [túi refill](/san-pham) cho lần mua tiếp theo."""),
    ("diem-xanh-online", "Điểm xanh online cùng Cocoon sống xanh mỗi ngày",
     "Tham gia sống xanh mỗi ngày và tích điểm đổi quà cùng Cocoon.", 2,
     """Sống xanh không phải là việc quá khó. Chương trình điểm xanh online giúp bạn ghi nhận những hành động thân thiện với môi trường và nhận lại những phần quà nho nhỏ.

![Cùng sống xanh mỗi ngày]({img1})

## Điểm xanh là gì?

Điểm xanh là điểm thưởng được cộng khi bạn thực hiện các hành động tích cực, ví dụ chọn sản phẩm refill hoặc mang vỏ chai rỗng đến tái chế.

## Cách tích điểm

1. Tạo tài khoản và đăng nhập trên website.
2. Thực hiện các hành động xanh được liệt kê trong chương trình.
3. Điểm được cộng vào tài khoản của bạn sau khi được xác nhận.

![Túi refill tiết kiệm]({img2})

## Những hành động xanh gợi ý

- **Dùng túi refill**: đổ lại vào chai cũ thay vì mua chai mới.
- **Mang vỏ chai đi tái chế**: tham gia [chương trình thu hồi vỏ chai](/bai-viet/chuong-trinh-thu-hoi-vo-chai-doi-tui-xanh).
- **Chia sẻ với bạn bè**: lan toả lối sống xanh đến nhiều người hơn.

## Đổi điểm lấy quà

Khi tích đủ điểm, bạn có thể đổi lấy các phần quà tương ứng. Danh sách quà và mốc điểm sẽ được cập nhật trong chương trình.

> Mỗi ngày một hành động xanh, cả năm là một hành trình dài.

Hãy bắt đầu từ hôm nay và cùng nhau tạo nên khác biệt."""),
    ("cach-cham-soc-da-dung-cach-moi-ngay", "Chăm sóc da đúng cách mỗi ngày",
     "Quy trình ba bước đơn giản: làm sạch, dưỡng ẩm và chống nắng.", 3,
     """Chăm sóc da không cần quá phức tạp. Chỉ cần ba bước cơ bản thực hiện đều đặn, làn da của bạn sẽ khoẻ và dễ chịu hơn rất nhiều.

## Bước 1: Làm sạch

Làm sạch giúp loại bỏ bụi bẩn, dầu thừa và lớp trang điểm sau một ngày dài. Hãy chọn sản phẩm dịu nhẹ, không làm da khô căng.

![Nước tẩy trang]({img1})

- Buổi tối: tẩy trang trước, sau đó rửa mặt với gel làm sạch.
- Buổi sáng: chỉ cần rửa mặt nhẹ nhàng với nước hoặc gel dịu nhẹ.

> Lưu ý: không chà xát mạnh, hãy massage nhẹ nhàng bằng đầu ngón tay.

## Bước 2: Cân bằng và dưỡng ẩm

Sau khi làm sạch, da cần được cấp lại độ ẩm. Nước cân bằng giúp da dễ hấp thu các bước dưỡng phía sau, còn kem hoặc thạch dưỡng giúp khoá ẩm.

![Nước cân bằng]({img2})

### Gợi ý theo loại da

- **Da dầu**: chọn kết cấu mỏng nhẹ, dạng gel hoặc thạch.
- **Da khô**: ưu tiên sản phẩm có độ ẩm cao và kết cấu mềm mịn.
- **Da nhạy cảm**: chọn sản phẩm không chứa cồn, ít thành phần và thử trước ở vùng nhỏ.

## Bước 3: Chống nắng

Chống nắng là bước quan trọng vào ban ngày, kể cả khi trời râm. Hãy thoa đủ lượng và thoa lại sau vài giờ nếu ra ngoài nhiều.

![Sữa chống nắng]({img3})

## Thói quen nhỏ giúp da đẹp hơn

1. Uống đủ nước mỗi ngày.
2. Ngủ đủ giấc.
3. Thay vỏ gối thường xuyên.
4. Không nặn mụn bằng tay.

Hãy kiên trì vài tuần để thấy sự khác biệt. Bạn có thể xem các sản phẩm phù hợp trong mục [dưỡng da](/san-pham?category=duong-da)."""),
]


def main():
    now = datetime.now(timezone.utc)
    with SessionLocal() as db:
        ensure_bucket()
        if not db.scalar(select(Product.id).limit(1)):
            seed_catalog(db, now)
        if not db.scalar(select(Post.id).limit(1)):
            seed_posts(db, now)
        db.commit()
    print("Seed xong.")


def seed_catalog(db, now):
    cats = {s: Category(name=n, slug=s) for s, n in CATEGORIES.items()}
    promos = {
        k: Promotion(name=n, discount_percent=d, start_at=now - timedelta(days=1), end_at=now + timedelta(days=60))
        for k, (n, d) in PROMOS.items()
    }
    db.add_all([*cats.values(), *promos.values()])
    db.flush()
    for slug, name, cat, price, desc, promo in PRODUCTS:
        db.add(Product(slug=slug, name=name, category_id=cats[cat].id, price=price, description=desc,
                       sold_count=120 + zlib.crc32(slug.encode()) % 4880,  # số lượt mua mẫu, ổn định theo slug
                       image_url=upload_seed_image("products", slug),
                       images=[upload_seed_image("products", f"{slug}-2")] if slug in GALLERY_EXTRAS else [],
                       details=build_details(slug, name, cat, desc), promotion_id=promos[promo].id if promo else None))


def seed_posts(db, now):
    for i, (slug, title, summary, n, content) in enumerate(POSTS):  # bài đầu tiên là mới nhất
        imgs = {f"img{k}": upload_seed_image("posts", f"{slug}-{k}") for k in range(1, n + 1)}
        db.add(Post(slug=slug, title=title, summary=summary, content=content.format(**imgs),
                    image_url=upload_seed_image("posts", slug), created_at=now - timedelta(days=i * 3)))


if __name__ == "__main__":
    main()
