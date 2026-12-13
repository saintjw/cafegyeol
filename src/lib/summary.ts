/**
 * 리뷰 요약 문장을 짧게: 쉼표로 나뉜 앞의 몇 구절만 남긴다.
 * '새벽까지 영업, 넓은 공간, 베이커리와 음료·와인' → ['새벽까지 영업', '넓은 공간']
 * 괄호 안 쉼표는 자르지 않는다.
 */
export function briefPoints(text: string | undefined, max = 2): string[] {
  if (!text) return [];
  const parts: string[] = [];
  let buf = '';
  let depth = 0;
  for (const ch of text) {
    if (ch === '(' || ch === '（') depth++;
    if (ch === ')' || ch === '）') depth = Math.max(0, depth - 1);
    if (depth === 0 && (ch === ',' || ch === ';')) {
      parts.push(buf);
      buf = '';
    } else buf += ch;
  }
  parts.push(buf);
  return parts
    .map((p) => p.trim().replace(/[.。]$/, ''))
    .filter(Boolean)
    .slice(0, max);
}
