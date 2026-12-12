import { photoSources } from '@/data/photos.generated';
import type { Cafe, PhotoKind } from '@/types/cafe';

export const photoKindLabel: Record<PhotoKind, string> = {
  exterior: '외관',
  interior: '실내',
  view: '뷰',
  signature: '시그니처',
  menu: '메뉴판',
  etc: '',
};

/** 앱에 실제로 들어 있는 사진만 돌려준다 */
export function photosOf(cafe: Cafe) {
  return (cafe.photos ?? [])
    .map((p) => ({ ...p, source: p.uri ? { uri: p.uri } : photoSources[`${cafe.id}/${p.file}`] }))
    .filter((p) => p.source != null);
}
