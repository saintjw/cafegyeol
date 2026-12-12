import type { CafeView } from '@/types/cafe';

/**
 * 지도 HTML. 앱(WebView)과 웹 미리보기(iframe)가 같이 쓴다.
 * - EXPO_PUBLIC_NAVER_MAP_KEY_ID 가 있으면 네이버 지도(NCP Maps, Dynamic Map)
 * - 없으면 OpenStreetMap(Leaflet)으로 대신 보여 준다
 * 마커 정보창의 "자세히 보기"를 누르면 부모에게 {type:'open', id} 메시지를 보낸다.
 *
 * NCP 콘솔 > Maps > Application 의 Web 서비스 URL 에 등록할 주소:
 *   http://localhost      (PC 미리보기)
 *   http://saintjw.dev    (앱 WebView 의 baseUrl = https://saintjw.dev/cafegyeol/)
 */
export const NAVER_MAP_KEY_ID = process.env.EXPO_PUBLIC_NAVER_MAP_KEY_ID;

const COLORS = { verified: '#3F7D58', local: '#6B4A35', franchise: '#9AA0A6' };

function points(cafes: CafeView[]) {
  return cafes
    .filter((c) => c.lat && c.lng)
    .map((c) => ({
      id: c.id,
      name: c.name,
      lat: c.lat,
      lng: c.lng,
      kind: c.status === 'verified' ? 'verified' : c.isFranchise ? 'franchise' : 'local',
      sub: c.signature[0]?.name ?? c.brand ?? c.tags.map((t) => '#' + t).join(' '),
    }))
    // 로컬이 위에 그려지도록 프랜차이즈 먼저
    .sort((a, b) => (a.kind === 'franchise' ? 0 : 1) - (b.kind === 'franchise' ? 0 : 1));
}

const common = (pts: ReturnType<typeof points>) => `
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>
  html,body,#m{margin:0;height:100%;font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif}
  .p{padding:10px 12px;min-width:150px;max-width:220px}
  .p b{display:block;font-size:14px;color:#2B211B;margin-bottom:2px}
  .p span{font-size:12px;color:#7A6A5E}
  .p a{display:inline-block;margin-top:6px;color:#fff;background:#6B4A35;padding:5px 10px;border-radius:8px;text-decoration:none;font-size:12px}
  .lg{position:absolute;z-index:999;left:8px;bottom:8px;background:#fffd;border-radius:8px;padding:6px 8px;font-size:11px;color:#2B211B}
  .lg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin:0 3px 0 6px}
  .dot{border:2px solid #fff;border-radius:50%;box-shadow:0 1px 3px #0005}
</style>
<script>
  var pts = ${JSON.stringify(pts).replace(/</g, '\\u003c')};
  var color = ${JSON.stringify(COLORS)};
  function send(id){
    var msg = JSON.stringify({ type:'open', id:id });
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(msg);
    else window.parent.postMessage(msg, '*');
  }
  function esc(s){ return String(s||'').replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function popup(p){ return '<div class="p"><b>'+esc(p.name)+'</b><span>'+esc(p.sub)+'</span><br><a href="#" onclick="send(\\''+p.id+'\\');return false;">자세히 보기</a></div>'; }
</script>`;

const legend = `<div class="lg"><i style="background:${COLORS.verified}"></i>직접 확인<i style="background:${COLORS.local}"></i>로컬<i style="background:${COLORS.franchise}"></i>프랜차이즈</div>`;

function naverHtml(pts: ReturnType<typeof points>, keyId: string) {
  return `<!doctype html><html lang="ko"><head>${common(pts)}
<script src="https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(keyId)}"></script>
</head><body><div id="m"></div>${legend}
<script>
  window.navermap_authFailure = function(){
    document.getElementById('m').innerHTML = '<p style="padding:20px;color:#B3261E">네이버 지도 인증 실패: NCP 콘솔에 이 주소(' + location.origin + ')가 Web 서비스 URL로 등록돼 있는지 확인하세요.</p>';
  };
  var map = new naver.maps.Map('m', { zoomControl: true, zoomControlOptions: { position: naver.maps.Position.TOP_RIGHT } });
  var info = new naver.maps.InfoWindow({ borderWidth: 0, backgroundColor: '#fff', anchorSize: new naver.maps.Size(10, 8), disableAnchor: false });
  var bounds = null;
  pts.forEach(function(p){
    var size = p.kind==='franchise' ? 12 : 16;
    var pos = new naver.maps.LatLng(p.lat, p.lng);
    var mk = new naver.maps.Marker({
      position: pos, map: map,
      icon: { content: '<div class="dot" style="width:'+size+'px;height:'+size+'px;background:'+color[p.kind]+'"></div>', anchor: new naver.maps.Point(size/2+2, size/2+2) }
    });
    naver.maps.Event.addListener(mk, 'click', function(){ info.setContent(popup(p)); info.open(map, mk); });
    bounds = bounds ? bounds.extend(pos) : new naver.maps.LatLngBounds(pos, pos);
  });
  naver.maps.Event.addListener(map, 'click', function(){ info.close(); });
  if (bounds) { map.fitBounds(bounds, { top: 30, right: 30, bottom: 30, left: 30 }); if (map.getZoom() > 16) map.setZoom(16); }
  else map.setCenter(new naver.maps.LatLng(35.82, 127.1));
</script></body></html>`;
}

function osmHtml(pts: ReturnType<typeof points>) {
  return `<!doctype html><html lang="ko"><head>${common(pts)}
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>.leaflet-popup-content{margin:0}</style>
</head><body><div id="m"></div>${legend}
<script>
  var map = L.map('m');
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map);
  var ll = [];
  pts.forEach(function(p){
    L.circleMarker([p.lat,p.lng], { radius: p.kind==='franchise'?6:8, color:'#fff', weight:2, fillColor: color[p.kind], fillOpacity:1 })
      .addTo(map).bindPopup(popup(p));
    ll.push([p.lat,p.lng]);
  });
  if (ll.length) map.fitBounds(ll, { padding:[30,30], maxZoom:16 }); else map.setView([35.82,127.1], 11);
</script></body></html>`;
}

export function mapHtml(cafes: CafeView[]) {
  const pts = points(cafes);
  return NAVER_MAP_KEY_ID ? naverHtml(pts, NAVER_MAP_KEY_ID) : osmHtml(pts);
}
