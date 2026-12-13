#!/usr/bin/env python3
"""local-cafes.json(큐레이션 2,291곳)을 카페결 앱 Cafe 스키마로 변환한다.

앱 타입(src/types/cafe.ts)에 없는 정보는 버리지 않고 각 레코드의
`curated` 확장 객체에 보존한다. 앱에 타입 필드를 추가하면 바로 쓸 수 있다.

사용법:
    python3 convert_to_cafegyeol.py [--input PATH] [--output PATH] [--include-photos]

- 기본 출력은 사진 권리가 미확인이라 앱 `photos` 필드를 비우고
  `curated.photo_url`에만 보존한다. --include-photos 를 주면
  CafePhoto(uri) 형태로 `photos`에도 넣는다(권리 확인 후에만 사용할 것).
- 매핑되지 않은 (region_group, region) 조합이 있으면 에러로 종료한다.
"""
import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path

# (region_group, region 원본 표기) -> (provinceId, cityId, 도시 표시명)
# region 열이 구 단위 표기인 권역(경상/대전·세종/광주·전남)은 아래 접두사 매핑을 쓴다.
REGION_MAP = {
    ("서울", "서울 성수동"): ("seoul", "seongsu", "성수동"),
    ("전북", "전북특별자치도 전주시"): ("jeonbuk", "jeonju", "전주"),
    ("전북", "전북특별자치도 군산시"): ("jeonbuk", "gunsan", "군산"),
    ("전북", "전북특별자치도 익산시"): ("jeonbuk", "iksan", "익산"),
    ("전북", "전북특별자치도 부안군"): ("jeonbuk", "buan", "부안"),
    ("전북", "전북특별자치도 고창군"): ("jeonbuk", "gochang", "고창"),
    ("전북", "전북특별자치도 정읍시"): ("jeonbuk", "jeongeup", "정읍"),
    ("전북", "전북특별자치도 완주군"): ("jeonbuk", "wanju", "완주"),
    ("전북", "전북특별자치도 남원시"): ("jeonbuk", "namwon", "남원"),
    ("전북", "전북특별자치도 임실군"): ("jeonbuk", "imsil", "임실"),
    ("강원", "강릉"): ("gangwon", "gangneung", "강릉"),
    ("강원", "속초"): ("gangwon", "sokcho", "속초"),
    ("강원", "춘천"): ("gangwon", "chuncheon", "춘천"),
    ("강원", "양양"): ("gangwon", "yangyang", "양양"),
    ("경기·인천", "수원"): ("gyeonggi", "suwon", "수원"),
    ("경기·인천", "인천"): ("incheon", "incheon", "인천"),
    ("충청", "부여"): ("chungnam", "buyeo", "부여"),
    ("충청", "공주"): ("chungnam", "gongju", "공주"),
    ("충청", "충주"): ("chungbuk", "chungju", "충주"),
    ("충청", "청주"): ("chungbuk", "cheongju", "청주"),
    ("제주", "제주시"): ("jeju", "jejusi", "제주시"),
    ("제주", "서귀포시"): ("jeju", "seogwiposi", "서귀포시"),
}

# (region_group, region 접두사) -> (provinceId, cityId, 도시 표시명)
REGION_PREFIX_MAP = [
    (("경상", "대구광역시"), ("daegu", "daegu", "대구")),
    (("경상", "부산광역시"), ("busan", "busan", "부산")),
    (("경상", "경상북도 경주시"), ("gyeongbuk", "gyeongju", "경주")),
    (("대전·세종", "대전광역시"), ("daejeon", "daejeon", "대전")),
    (("대전·세종", "세종특별자치시"), ("sejong", "sejong", "세종")),
    (("광주·전남", "전남광주통합특별시 여수시"), ("jeonnam", "yeosu", "여수")),
    (("광주·전남", "전남광주통합특별시"), ("gwangju", "gwangju", "광주")),
]

PROVINCE_NAMES = {
    "seoul": "서울특별시", "incheon": "인천광역시", "gyeonggi": "경기도",
    "gangwon": "강원특별자치도", "chungbuk": "충청북도", "chungnam": "충청남도",
    "daejeon": "대전광역시", "sejong": "세종특별자치시",
    "jeonbuk": "전북특별자치도", "gwangju": "광주광역시", "jeonnam": "전라남도",
    "daegu": "대구광역시", "busan": "부산광역시", "gyeongbuk": "경상북도",
    "jeju": "제주특별자치도",
}


def resolve_region(rec):
    key = (rec.get("region_group"), rec.get("region"))
    if key in REGION_MAP:
        return REGION_MAP[key]
    for (group, prefix), value in REGION_PREFIX_MAP:
        if key[0] == group and (key[1] or "").startswith(prefix):
            return value
    return None


PRICE_RE = re.compile(r"\s*([\d]{1,3}(?:,\d{3})+|\d{4,6})\s*원(?:부터|대|~)?\s*$")


def parse_signature(text):
    """시그니처 텍스트 -> MenuItem[] (끝에 'N원'이 있으면 price로 분리).

    규칙: 앞의 '추정:' 접두사 제거, 괄호 밖의 쉼표로만 분리
    ('6,000원'처럼 숫자 사이 쉼표는 자르지 않음. '·'는 '브라운·블랙' 같은
    한 메뉴 이름에 쓰여서 자르지 않음), 빈 항목·'등' 단독 항목 제거.
    """
    if not text:
        return []
    text = re.sub(r"^\s*추정\s*:\s*", "", text.strip())
    parts, buf, depth = [], "", 0
    for i, ch in enumerate(text):
        if ch in "([{":
            depth += 1
        elif ch in ")]}":
            depth = max(0, depth - 1)
        between_digits = 0 < i < len(text) - 1 and text[i - 1].isdigit() and text[i + 1].isdigit()
        if depth == 0 and ch in ",，" and not between_digits:
            parts.append(buf)
            buf = ""
        else:
            buf += ch
    parts.append(buf)
    items = []
    for p in parts:
        name = re.sub(r"\s+", " ", p).strip(" .")
        name = re.sub(r"\s*등$", "", name).strip()
        price = None
        pm = PRICE_RE.search(name)
        if pm and name[:pm.start()].strip():
            price = int(pm.group(1).replace(",", ""))
            name = name[:pm.start()].strip()
        if name and name != "등":
            items.append({"name": name, "price": price} if price else {"name": name})
    return items


def is_estimated(rec):
    """시그니처가 공식 표기가 아니라 추정인지 (카드에 '추정' 표시용)."""
    sig = (rec.get("signature_menu") or "").strip()
    basis = rec.get("signature_basis") or ""
    return bool(sig) and (sig.startswith("추정") or "추정" in basis or "미확인" in basis)


def parse_count(v):
    """네이버 리뷰수: 92 / '1,276 이상' / '73+' -> (숫자, 하한표기 여부). 없으면 (None, False)."""
    if v is None or isinstance(v, bool):
        return None, False
    if isinstance(v, (int, float)):
        return int(v), False
    m = re.search(r"\d[\d,]*", str(v))
    if not m:
        return None, False
    return int(m.group(0).replace(",", "")), bool(re.search(r"이상|\+", str(v)))


def app_id(rec, city_id):
    """앱용 영문 ID: cityId-원본ID (예: gunsan-gs-001). 관리자 경로·사진 폴더에 한글을 피한다."""
    return f"{city_id}-{(rec.get('source_id') or rec['id']).lower()}"


def clean(d):
    """None/빈 값을 제거한 dict (curated 확장 객체용)."""
    return {k: v for k, v in d.items() if v not in (None, "", [], {})}


def convert(rec, include_photos=False):
    resolved = resolve_region(rec)
    if resolved is None:
        key = (rec.get("region_group"), rec.get("region"))
        raise ValueError(f"매핑되지 않은 지역: {key} (id={rec.get('id')})")
    province_id, city_id, _city_name = resolved

    cafe = {
        "id": app_id(rec, city_id),          # 마스터 ID는 curated.masterId
        "cityId": city_id,
        "name": rec["name"],
        "roadAddress": rec.get("address"),   # 우리 주소는 도로명 주소
        "source": "manual",                  # 앱 source enum 중 수기 큐레이션에 해당
        "status": "unvisited",               # 직접 방문 확인(verified)이 아님
        "tags": rec.get("tags") or [],
        "signature": parse_signature(rec.get("signature_menu")),
        "menu": [],                          # 메뉴판 전체 데이터 없음
        # 우리 데이터는 체인 제외·로컬만 수집했으므로 로컬로 명시.
        # 앱은 franchise=false를 자동 브랜드 판단보다 우선한다.
        "franchise": False,
    }
    if rec.get("latitude") is not None and rec.get("longitude") is not None:
        cafe["lat"] = rec["latitude"]
        cafe["lng"] = rec["longitude"]
    if rec.get("phone"):
        cafe["telephone"] = rec["phone"]
    if rec.get("opening_hours"):
        # 앱 hours 필드에 그대로 대응. 휴무일은 curated에 별도 보존.
        cafe["hours"] = rec["opening_hours"]
    cafe = clean(cafe)
    cafe.setdefault("tags", [])
    cafe.setdefault("signature", [])
    cafe.setdefault("menu", [])

    if include_photos and rec.get("photo_url"):
        cafe["photos"] = [{
            "uri": rec["photo_url"],
            "kind": "etc",
            "credit": rec.get("photo_source") or "출처 미확인",
            "license": rec.get("photo_rights_status") or "권리 미확인",
        }]

    visitors, visitors_lower = parse_count(rec.get("naver_visitor_reviews"))
    blogs, blogs_lower = parse_count(rec.get("naver_blog_reviews"))

    # 앱 타입에 없는 큐레이션 정보 보존
    cafe["curated"] = clean({
        "masterId": rec["id"],                            # 시트 마스터 ID (전북-군산-GS-001)
        "provinceId": province_id,
        "regionGroup": rec.get("region_group"),
        "region": rec.get("region"),
        "area": rec.get("area"),                          # 상권
        "closedDays": rec.get("closed_days"),
        "mainMenu": rec.get("main_menu"),
        "signatureEstimated": is_estimated(rec) or None,  # 공식 시그니처가 아니면 true
        "signatureBasis": rec.get("signature_basis"),     # 공식/추정 근거
        "priceRange": rec.get("price_range"),
        "reviewPros": rec.get("review_pros"),
        "reviewCons": rec.get("review_cons"),
        "naverVisitorReviews": visitors,
        "naverVisitorReviewsLowerBound": visitors_lower or None,  # '1,276 이상' 같은 하한 표기
        "naverBlogReviews": blogs,
        "naverBlogReviewsLowerBound": blogs_lower or None,
        "naverReviewSource": rec.get("naver_review_source"),  # 기준 시점 포함
        "photoUrl": rec.get("photo_url"),
        "photoSource": rec.get("photo_source"),
        "photoRightsStatus": rec.get("photo_rights_status"),
        "sourceUrl": rec.get("source_url"),
        "collectedAt": rec.get("collected_at"),
        "verificationStatus": rec.get("verification_status"),
        "coordinateSource": rec.get("coordinate_source"),
        "sourceSheet": rec.get("source_sheet"),
        "sourceId": rec.get("source_id"),
        "raw": rec.get("_raw"),
    })
    return cafe


def main():
    here = Path(__file__).resolve().parent
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--input", default=str(here / "local-cafes.json"))
    ap.add_argument("--output", default=str(here / "cafegyeol-cafes.json"))
    ap.add_argument("--include-photos", action="store_true",
                    help="권리 미확인 사진을 앱 photos 필드에도 넣는다")
    ap.add_argument("--app", metavar="DIR",
                    help="앱에 넣을 가벼운 파일(DIR/cafes.curated.json, 카페 배열)도 쓴다")
    args = ap.parse_args()

    data = json.loads(Path(args.input).read_text(encoding="utf-8"))
    records = data["cafes"] if isinstance(data, dict) else data

    try:
        cafes = [convert(r, include_photos=args.include_photos) for r in records]
    except ValueError as e:
        print(f"오류: {e}", file=sys.stderr)
        return 1

    ids = [c["id"] for c in cafes]
    assert len(ids) == len(set(ids)), "ID 중복 발견"
    for c in cafes:
        for f in ("id", "cityId", "name", "source", "status", "tags", "signature", "menu"):
            assert f in c, f"필수 필드 누락: {f} ({c.get('id')})"

    city_counts = Counter(c["cityId"] for c in cafes)
    cities, seen = [], set()
    for (group, region), (prov, city, name) in list(REGION_MAP.items()) + REGION_PREFIX_MAP:
        if city in city_counts and city not in seen:
            seen.add(city)
            cities.append({"id": city, "provinceId": prov, "name": name,
                           "intro": "", "cafeCount": city_counts[city]})
    provinces = [{"id": p, "name": PROVINCE_NAMES[p], "open": True}
                 for p in dict.fromkeys(c["provinceId"] for c in cities)]

    out = {
        "meta": {
            "title": "카페결 앱용 변환 데이터 (로컬카페 큐레이션)",
            "source": str(args.input),
            "totalCafes": len(cafes),
            "includePhotos": args.include_photos,
            "notes": [
                "cafes 배열의 각 항목은 앱 Cafe 타입 + curated 확장 객체",
                "사진은 권리 미확인이라 기본적으로 curated.photoUrl에만 보존",
                "네이버 리뷰수는 curated에 기준 시점(naverReviewSource)과 함께 보존",
                "provinceId seoul/incheon/daegu/busan/daejeon/sejong/gwangju는 앱 ProvinceId에 추가 필요",
            ],
        },
        "provinces": provinces,
        "cities": cities,
        "cafes": cafes,
    }
    Path(args.output).write_text(
        json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if args.app:
        # 앱 번들용: 화면에 쓰는 정보만 남긴다 (사진 권리·좌표 근거·원본 사본은 전체 파일에만)
        # 검증상태·리뷰수 출처 원문은 길어서 앱에는 판단 결과만 넣는다.
        keep = {"masterId", "provinceId", "area", "closedDays", "mainMenu", "signatureEstimated",
                "priceRange", "reviewPros", "reviewCons", "naverVisitorReviews",
                "naverVisitorReviewsLowerBound", "naverBlogReviews", "naverBlogReviewsLowerBound",
                "sourceUrl", "collectedAt"}
        check_re = re.compile(r"방문 전 확인|확인 필요|상이|차이|불일치|재확인|충돌")
        date_re = re.compile(r"20\d\d-\d\d(?:-\d\d)?")

        def slim_curated(cur):
            out = {k: v for k, v in cur.items() if k in keep}
            if check_re.search(cur.get("verificationStatus") or ""):
                out["checkBeforeVisit"] = True       # '방문 전 확인' 배지
            if out.get("naverVisitorReviews") is not None or out.get("naverBlogReviews") is not None:
                dates = date_re.findall(cur.get("naverReviewSource") or "")
                if dates:
                    out["naverReviewAt"] = max(dates)  # 리뷰수 기준/조회일
            return out

        slim = [{**c, "curated": slim_curated(c["curated"])} for c in cafes]
        app_file = Path(args.app) / "cafes.curated.json"
        app_file.write_text(json.dumps(slim, ensure_ascii=False, separators=(",", ":")) + "\n",
                            encoding="utf-8")
        print(f"앱용 파일: {app_file} ({app_file.stat().st_size / 1e6:.2f}MB)")

    n = len(cafes)
    has = lambda f: sum(1 for c in cafes if f(c))
    print(f"변환 완료: {n}곳, 도시 {len(cities)}개, 권역 {len(provinces)}개 -> {args.output}")
    print(f"  좌표 {has(lambda c: 'lat' in c)} ({has(lambda c: 'lat' in c)/n:.1%})"
          f" / 사진URL {has(lambda c: c['curated'].get('photoUrl'))}"
          f" / 네이버 방문자 {has(lambda c: c['curated'].get('naverVisitorReviews') is not None)}"
          f" / 블로그 {has(lambda c: c['curated'].get('naverBlogReviews') is not None)}"
          f" / 시그니처 {has(lambda c: c['signature'])}")
    for c in cities:
        print(f"  {c['name']}({c['id']}): {c['cafeCount']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
