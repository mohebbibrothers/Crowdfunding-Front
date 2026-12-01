# راه‌اندازی هفت دستهٔ حرکت‌ها (کار سمت بک‌اند)

دسته‌ها از API می‌آیند (`GET /api/v1/campaign-categories`) و فرانت هیچ فهرست ثابتی
ندارد جز آیکون‌ها؛ پس این هفت مورد باید یک بار در بک‌اند ساخته شوند تا در صفحهٔ
`/campaigns` و کارت‌ها دیده شوند.

## ۱) ساخت دسته‌ها

نیاز به توکن کارمند (`IsStaffRole`). متغیرها را پر کنید و اسکریپت را اجرا کنید:

```bash
API=https://api.alavi-fars.ir
TOKEN="<توکن ادمین>"

post_category () {
  curl -sS -X POST "$API/api/v1/admin/campaign-categories" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "$1" | python3 -c "import sys,json;d=json.load(sys.stdin);print('✓', d.get('title'), d.get('slug'), d.get('id'))"
}

post_category '{"title":"بازگشت به تحصیل ترک‌تحصیلی‌ها","slug":"back-to-school","icon_name":"back-to-school","display_order":10}'
post_category '{"title":"هدایت دانش‌آموزان محروم نخبه به مدارس سمپاد","slug":"sampad-talents","icon_name":"award","display_order":20}'
post_category '{"title":"ایجاد اشتغال برای محرومین","slug":"employment","icon_name":"briefcase","display_order":30}'
post_category '{"title":"برگزاری اردوی پزشکی در مناطق محروم","slug":"medical-camp","icon_name":"stethoscope","display_order":40}'
post_category '{"title":"ساخت فضای ورزشی در مناطق محروم","slug":"sports-space","icon_name":"sports-hall","display_order":50}'
post_category '{"title":"ساخت مدرسه در مناطق محروم","slug":"school-building","icon_name":"school-building","display_order":60}'
post_category '{"title":"تجهیز و تکمیل ساخت مسجد","slug":"mosque","icon_name":"mosque","display_order":70}'
```

> `icon_name` از قبل در فرانت پشتیبانی می‌شود (`src/components/ui/category-icon.tsx`).
> اگر نام دیگری بدهید، کارت آیکون پیش‌فرض می‌گیرد و صفحه نمی‌شکند.

## ۲) ساخت حرکت (آنچه ادمین پر می‌کند)

```bash
curl -sS -X POST "$API/api/v1/admin/campaigns" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{
    "benefactor_id": "<UUID خیریه>",
    "category_id": "<UUID دسته>",
    "title": "ساخت مدرسه در روستای …",
    "slug": "school-village-xyz",
    "subtitle": "۳۰۰ سهم ۵۰۰ هزار تومانی برای ساخت دو کلاس درس",
    "why_and_what": "متن کامل چرا و چه‌کار…",
    "province": "سیستان و بلوچستان",
    "city": "زاهدان",
    "total_shares": 300,
    "share_price_rial": 5000000,
    "min_shares_per_order": 1,
    "status": "active",
    "urgency_level": "normal",
    "ends_at": "2027-03-20T20:30:00+03:30"
  }'
```

فیلدهای الزامی: `benefactor_id`، `title`، `slug`، `total_shares`، `share_price_rial`.
اختیاری ولی مؤثر در نمایش: `subtitle`، `province`، `city`، `urgency_level`،
`is_featured`، `cover_image_url`، `ends_at`.

## ۳) کنترل نهایی

```bash
curl -s "$API/api/v1/campaign-categories" | python3 -m json.tool | head -40
curl -s "$API/api/v1/campaigns?status=active" | python3 -c "import sys,json;print(json.load(sys.stdin)['count'],'حرکت فعال')"
```

اگر هر هفت دسته در پاسخ بودند، صفحهٔ `/campaigns` بدون هیچ تغییری در فرانت
همهٔ آن‌ها را به‌صورت چیپ نشان می‌دهد.
