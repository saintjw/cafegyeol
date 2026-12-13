/**
 * 태그 정리: 시트·관리자·네이버에서 온 제각각인 태그(2,500종 넘음)를
 * 필터에 쓰는 대표 태그(테마) 30개 정도로 묶는다. 원래 태그는 지우지 않는다
 * (상세 화면과 검색에서 그대로 쓴다).
 *
 * 규칙: 띄어쓰기를 뺀 태그에 `match`가 들어 있으면 그 테마.
 * `not`에 걸리면 제외 ("주차 불가"가 '주차'가 되지 않게).
 * 새 표현이 보이면 match 에 단어만 추가하면 된다.
 */

export type ThemeGroup = '뷰' | '공간' | '메뉴' | '편의' | '분위기';

type Rule = { theme: string; group: ThemeGroup; match: RegExp; not?: RegExp };

/** 부정 표현: 이런 말이 붙은 태그는 어떤 테마에도 넣지 않는다 */
const NEGATIVE = /불가|금지|없음|안됨|어려|협소|제한|부족/;

export const THEME_RULES: Rule[] = [
  // 뷰
  { theme: '오션뷰', group: '뷰', match: /오션|바다|해변|해안|바닷|항구|등대뷰|등대해|포구|해수욕|비치|광안리|협재|애월/ },
  { theme: '호수·강뷰', group: '뷰', match: /호수|리버|강뷰|강변|강가|낙동강|금강|한강|댐|저수지|옥정호|대청호|소양강|호반/ },
  { theme: '산·숲뷰', group: '뷰', match: /숲|산뷰|마운틴|계곡|산속|산자락|팔공산|설악|한라산|편백|대나무/ },
  { theme: '논밭·시골', group: '뷰', match: /논뷰|들판|평야|전원|시골|농촌|보리밭|핑크뮬리|청보리/ },
  { theme: '야경', group: '뷰', match: /야경|시티뷰|도심뷰/ },
  { theme: '노을·전망', group: '뷰', match: /노을|일몰|선셋|전망|뷰맛집|^뷰$|탁트인/ },
  { theme: '루프탑', group: '뷰', match: /루프탑|옥상/ },

  // 공간
  { theme: '대형카페', group: '공간', match: /대형|넓은공간|넓은매장|넓은좌석|본관|별관|복층|단독건물|넓은홀/, not: /주차/ },
  { theme: '정원', group: '공간', match: /정원|마당|잔디|가든|플랜테리어|식물|화원|플라워|꽃/ },
  { theme: '테라스·야외석', group: '공간', match: /테라스|야외|노천|불멍/ },
  { theme: '한옥·고택', group: '공간', match: /한옥|고택|전통가옥|기와/ },
  { theme: '개조 건물', group: '공간', match: /개조|적산가옥|구옥|창고|양옥|근대건축|폐교|목욕탕|정미소/ },
  { theme: '갤러리·문화공간', group: '공간', match: /갤러리|전시|문화공간|복합문화|북카페|책방|책읽|독서|서점|공방|미술/ },
  { theme: '통창', group: '공간', match: /통창|통유리|채광|창가/ },
  { theme: '단체석', group: '공간', match: /단체|모임|^룸|룸·|대관/, not: /쇼룸|독서모임/ },

  // 메뉴
  { theme: '베이커리', group: '메뉴', match: /베이커리|빵|제과|소금빵|크루아상|크로와상|사워도우|베이글|스콘|바게트|식빵|깜빠뉴|브레드/ },
  { theme: '디저트', group: '메뉴', match: /디저트|케이크|타르트|구움과자|휘낭시에|마카롱|까눌레|쿠키|푸딩|수플레|티라미수|와플|크로플|도넛|젤라또|아이스크림|파르페|산도|모찌|파블로바|마들렌|카이막|에그타르트|화과자|양갱/ },
  { theme: '브런치', group: '메뉴', match: /브런치|샌드위치|파스타|프렌치토스트|피자|토스트|식사|샐러드|플레이트/ },
  { theme: '로스터리·스페셜티', group: '메뉴', match: /로스터리|로스팅|스페셜티|핸드드립|필터커피|드립|에스프레소|커피바|원두|브루잉|싱글오리진|커피맛집|커피전문/ },
  { theme: '전통차·찻집', group: '메뉴', match: /전통차|찻집|한방차|쌍화차|티룸|티카페|홍차|다원|다실|녹차|말차|밀크티|차전문|전통디저트/ },
  { theme: '빙수', group: '메뉴', match: /빙수/ },
  { theme: '비건·글루텐프리', group: '메뉴', match: /비건|글루텐|채식|쌀디저트|쌀빵/ },

  // 편의
  { theme: '주차', group: '편의', match: /주차/, not: /제주차/ },
  { theme: '반려동물 동반', group: '편의', match: /반려|애견|강아지|펫|애완|댕댕/ },
  { theme: '아이와 함께', group: '편의', match: /아이동반|키즈|유아|가족모임|가족방문|가족나들이|가족존|가족단위|어린이|아기의자|아기/, not: /노키즈|아기자기/ },
  { theme: '노키즈존', group: '편의', match: /노키즈/ },
  { theme: '늦게까지', group: '편의', match: /심야|늦은|늦게|24시|새벽|야간영업|밤늦/ },
  { theme: '아침 일찍', group: '편의', match: /이른|아침|모닝|조조/ },
  { theme: '가성비', group: '편의', match: /가성비|저렴|합리적|착한가격|대용량/ },
  { theme: '카공·작업', group: '편의', match: /카공|작업|콘센트|와이파이|노트북|스터디|공부/ },

  // 분위기
  { theme: '조용한', group: '분위기', match: /조용|차분|아늑|한적|혼카페|고즈넉/ },
  { theme: '감성·인테리어', group: '분위기', match: /감성|인테리어|빈티지|레트로|유럽풍|모던|우드톤|앤틱|엔틱|미니멀|이국적/ },
  { theme: '사진 명소', group: '분위기', match: /사진|포토|인생샷|인스타/ },
  { theme: '데이트', group: '분위기', match: /데이트|커플/ },
  { theme: '동네카페', group: '분위기', match: /동네|골목|소규모|소형|주택가|아담/ },
];

export const THEMES = THEME_RULES.map((r) => r.theme);
const order = new Map(THEMES.map((t, i) => [t, i]));

const squash = (s: string) => s.replace(/\s+/g, '');

/** 원래 태그 목록 → 대표 태그(테마) 목록, 규칙 순서대로 */
export function themesOf(tags: string[]): string[] {
  const out = new Set<string>();
  for (const raw of tags) {
    const t = squash(raw);
    if (!t) continue;
    for (const r of THEME_RULES) {
      if (!r.match.test(t)) continue;
      if (r.theme !== '노키즈존' && NEGATIVE.test(t)) continue;
      if (r.not?.test(t)) continue;
      out.add(r.theme);
    }
  }
  return [...out].sort((a, b) => order.get(a)! - order.get(b)!);
}

/** 목록에 있는 테마와 카페 수 (규칙 순서) — 필터 칩용 */
export function themeCounts(cafes: { themes: string[] }[]) {
  const n = new Map<string, number>();
  for (const c of cafes) for (const t of c.themes) n.set(t, (n.get(t) ?? 0) + 1);
  return THEMES.filter((t) => n.has(t)).map((t) => ({ theme: t, count: n.get(t)! }));
}
