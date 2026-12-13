# 카페결 변환 스크립트

`local-cafes.json`(큐레이션 2,291곳, 29개 지역) → 카페결 앱 `Cafe` 스키마 변환.

## 사용법

```bash
python3 convert_to_cafegyeol.py                 # 기본: cafegyeol-cafes.json 생성
python3 convert_to_cafegyeol.py --input A.json --output B.json
python3 convert_to_cafegyeol.py --include-photos  # 사진도 앱 photos 필드에 포함
```

Python 표준 라이브러리만 사용, 재실행 가능. 매핑되지 않은 지역이 있으면 에러로 종료한다.

## 출력 구조

```json
{ "meta": {...}, "provinces": [...15개], "cities": [...29개], "cafes": [...2,291개] }
```

`cafes` 각 항목은 앱 `Cafe` 타입 필드 + `curated` 확장 객체다.

## 매핑 결정

| 우리 데이터 | 앱 필드 | 비고 |
|---|---|---|
| id | `id` | 마스터 고유 ID 유지 (`전북-익산-IS-001` 등) |
| region_group/region | `cityId` + `curated.provinceId` | 29개 지역 매핑을 스크립트에 명시(구 단위 표기 권역은 접두사 매핑). 서울→`seoul/seongsu`, 인천→`incheon/incheon`, 대구→`daegu/daegu`, 부산→`busan/busan`, 경주→`gyeongbuk/gyeongju`, 대전→`daejeon/daejeon`, 세종→`sejong/sejong`, 광주→`gwangju/gwangju`, 여수→`jeonnam/yeosu` |
| name / address | `name` / `roadAddress` | 우리 주소는 도로명이라 `address`(지번)는 비움 |
| latitude/longitude | `lat`/`lng` | 2,189곳 (95.5%). 2026-12-13 상가정보 매칭+Places 확인으로 추가 지역 334곳 보완 |
| phone | `telephone` | |
| opening_hours | `hours` | 앱에 이미 있는 필드라 직접 대응 |
| tags | `tags` | 그대로 |
| signature_menu | `signature: [{name}]` | 가격 없음. `추정:` 접두사 제거, 괄호 밖 쉼표·`·`로 분리, 괄호 안 구분자는 유지 |
| (고정값) | `source:'manual'`, `status:'unvisited'`, `franchise:false`, `menu:[]` | 수기 큐레이션, 직접 방문 확인 아님, 체인 제외 수집이라 로컬 명시 |
| photo_url | `curated.photoUrl` | **권리 미확인이라 기본 출력에선 앱 `photos`에 넣지 않음.** `--include-photos` 시 `CafePhoto(uri, credit, license)`로 포함 |
| 그 외 전부 | `curated.*` | 상권(area), 휴무일, 주메뉴, 가격대, 리뷰 요약 장점/아쉬운점, 네이버 리뷰수+기준 시점, 출처/검증/좌표 출처, 원본 `_raw` |

## 앱 적용 상태 (2026-12-13 로컬 clone 반영, push 안 함)

1. `ProvinceId`에 seoul/incheon/daegu/busan/daejeon/sejong/gwangju 추가, `Cafe.curated` 타입 추가됨.
2. `regions.ts` 29개 도시 확장, 경상남도만 "준비 중" 유지.
3. `cafes.curated.json`은 변환 결과의 `cafes` 배열이며, 기존 전주·군산·익산 데이터와 중복 대조는 `scripts/merge-curated.mjs`가 재생성한다.
4. 상세 화면 `curated` 섹션 렌더링과 사진 정책 결정은 아직 남아 있다.
