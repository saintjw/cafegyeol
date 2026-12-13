import type { Cafe } from '@/types/cafe';

/** 네이버 방문자 + 블로그 리뷰 수 합계 (둘 다 없으면 undefined) — 정렬·카드용 */
export function reviewTotal(cafe: Cafe): number | undefined {
  const v = cafe.curated?.naverVisitorReviews;
  const b = cafe.curated?.naverBlogReviews;
  if (v == null && b == null) return undefined;
  return (v ?? 0) + (b ?? 0);
}

/** 1234 → '1,234', 하한 표기면 '1,234+' */
export function reviewLabel(n: number, lowerBound?: boolean) {
  return `${n.toLocaleString('ko-KR')}${lowerBound ? '+' : ''}`;
}

/** 리뷰 많은 순 (리뷰 수 없는 곳은 뒤로, 같은 수면 원래 순서 유지) */
export function byReviews<T extends Cafe>(list: T[]): T[] {
  return list
    .map((c, i) => ({ c, i, n: reviewTotal(c) ?? -1 }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((x) => x.c);
}
