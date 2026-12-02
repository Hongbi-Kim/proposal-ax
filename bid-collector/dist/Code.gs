// 자동 생성 파일 — 직접 고치지 말고 bid-collector/core.cjs·gas.js 를 고친 뒤 build.mjs 를 다시 실행하세요.
/*
 * 나라장터 입찰공고 수집 — 공통 로직 (Node·Google Apps Script 공용)
 *
 * - Node: require("./core.cjs") 로 불러 테스트·로컬 실행
 * - Apps Script: build.mjs 가 이 파일과 gas.js 를 합쳐 dist/Code.gs 를 만든다
 *   (Apps Script 에는 module 객체가 없으므로 맨 아래 export 는 무시된다)
 *
 * HTTP 는 동기 함수 http(url) -> 응답 문자열 로 주입한다.
 *   Apps Script: UrlFetchApp.fetch(url).getContentText()
 *   Node(run.mjs): curl 동기 실행
 */
var BidCore = (function () {
  var BASE = "https://apis.data.go.kr/1230000/ad/BidPublicInfoService02";
  var OP_LIST = "getBidPblancListInfoServcPPSSrch02"; // 나라장터검색조건에 의한 입찰공고용역조회
  var OP_ATCH = "getBidPblancListInfoAtchFileInfo02"; // 입찰공고목록 첨부파일정보조회
  var OP_BSIS = "getBidPblancListInfoServcBsisAmount02"; // 용역 기초금액조회
  var OP_EORDER = "getBidPblancListInfoEorderAtchFileInfo02"; // e발주 첨부파일정보조회 — 제안요청서가 여기에만 있는 공고가 있다
  var PAGE_SIZE = 100;
  var MAX_PAGES = 20; // 조회어 1개·구간 1개당 안전 상한(2,000건)
  var KST_MS = 9 * 60 * 60 * 1000;

  // 기본 키워드 — 시트의 「키워드」 탭이 비어 있을 때만 쓴다 (2026-11-24~30 실제 225건으로 점검)
  var DEFAULT_CONFIG = {
    queries: ["AI", "인공지능", "디지털", "교육", "역량강화", "리빙랩"],
    includeA: ["AI", "인공지능", "디지털", "DX", "AX", "SW", "코딩", "데이터", "에듀테크"],
    includeB: ["교육", "과정", "역량", "연수", "인재", "아카데미", "캠프", "양성", "리빙랩", "경진대회", "해커톤", "챌린지", "CHALLENGE", "프로그램", "콘텐츠"],
    includeClasses: [], // 이 분류는 포함어 검사 없이 통과(제외 규칙은 적용). 기본 없음
    excludeClasses: [
      "운영 및 유지관리", "운송서비스", "ICT사업 컨설팅", "보험서비스", "임대", "폐기물 처리",
      "시스템 운영환경 구축", "숙박서비스", "시설물관리, 청소 등", "전시관 및 홍보관 설치",
      "DB구축 및 자료입력", "설계", "CM", "수리", "디자인",
    ],
    excludeWords: [
      "유지보수", "유지관리", "유지 관리", "유지 보수", "감리", "ISP", "정보화전략", "마이그레이션", "전산", "서버", "네트워크", "장비", "시스템 구축", "플랫폼 구축", "시스템 개발", "고도화",
      "임차", "버스", "통학", "통근", "셔틀", "차량", "복사기", "복합기",
      "청소", "미화", "폐기물", "승강기", "공사", "설계", "건설", "건축", "증축", "PMC",
      "보험", "속기", "회의록",
      "조류독감", "살처분", "가축방역", "AIS",
      "마을만들기", "기초생활거점", "생활여건개조", "도시재생", "지역역량강화", "주민역량강화",
      "늘봄", "돌봄", "교육여행", "체험학습", "영화",
    ],
  };

  // ── 날짜 (항상 KST 기준 문자열) ────────────────────────────
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function kstParts(date) {
    var d = new Date(date.getTime() + KST_MS);
    return { y: d.getUTCFullYear(), m: pad(d.getUTCMonth() + 1), d: pad(d.getUTCDate()), h: pad(d.getUTCHours()), i: pad(d.getUTCMinutes()), s: pad(d.getUTCSeconds()) };
  }
  /** API 조회일시 형식 YYYYMMDDHHMM */
  function fmtApi(date) { var p = kstParts(date); return "" + p.y + p.m + p.d + p.h + p.i; }
  /** API 응답과 같은 형식 YYYY-MM-DD HH:MM:SS (문자열 비교용) */
  function fmtStamp(date) { var p = kstParts(date); return p.y + "-" + p.m + "-" + p.d + " " + p.h + ":" + p.i + ":" + p.s; }

  /**
   * [from, to] 를 API 한도 이하 구간으로 나눈다.
   * 한도는 '시각 차이'가 아니라 '날짜 칸수(최대 7일)'로 판정된다(실측 2026-11-30):
   *   11/24 00:00~11/30 23:59 통과, 11/23 13:39~11/30 13:38 → [07] 입력범위값 초과
   * 그래서 하루 단위(00:00~23:59)로 7일씩 끊는다. 첫날은 from 의 날짜 00:00 부터.
   */
  function splitWindows(from, to) {
    var out = [];
    var DAY = 24 * 60 * 60 * 1000;
    var p = kstParts(from);
    var dayStart = Date.UTC(p.y, Number(p.m) - 1, Number(p.d)) - KST_MS; // from 날짜의 KST 00:00
    var end = to.getTime();
    while (dayStart <= end) {
      var e = Math.min(dayStart + 7 * DAY - 60 * 1000, end);
      out.push({ bgn: fmtApi(new Date(dayStart)), end: fmtApi(new Date(e)) });
      dayStart += 7 * DAY;
    }
    return out;
  }

  // ── API 호출 ──────────────────────────────────────────────
  function qs(params) {
    var parts = [];
    for (var k in params) {
      if (params[k] === undefined || params[k] === null || params[k] === "") continue;
      // serviceKey 는 포털에서 받은 '인코딩된' 키를 그대로 붙인다(이중 인코딩 방지)
      parts.push(k + "=" + (k === "serviceKey" ? params[k] : encodeURIComponent(params[k])));
    }
    return parts.join("&");
  }
  function listUrl(key, win, query, pageNo) {
    return BASE + "/" + OP_LIST + "?" + qs({ serviceKey: key, type: "json", numOfRows: PAGE_SIZE, pageNo: pageNo, inqryDiv: 1, inqryBgnDt: win.bgn, inqryEndDt: win.end, bidNtceNm: query });
  }
  function atchUrl(key, no, ord) {
    return BASE + "/" + OP_ATCH + "?" + qs({ serviceKey: key, type: "json", numOfRows: 50, pageNo: 1, inqryDiv: 2, bidNtceNo: no, bidNtceOrd: ord, bsnsDivCd: 5 });
  }
  function eorderUrl(key, no, ord) {
    return BASE + "/" + OP_EORDER + "?" + qs({ serviceKey: key, type: "json", numOfRows: 50, pageNo: 1, inqryDiv: 2, bidNtceNo: no, bidNtceOrd: ord });
  }
  function bsisUrl(key, no, ord) {
    return BASE + "/" + OP_BSIS + "?" + qs({ serviceKey: key, type: "json", numOfRows: 10, pageNo: 1, inqryDiv: 2, bidNtceNo: no, bidNtceOrd: ord });
  }

  /** 응답 문자열 → { items, totalCount }. 오류면 code·message 를 담은 Error 를 던진다 */
  function parseResponse(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) {
      throw apiError("PARSE", "JSON 이 아닌 응답: " + String(text).slice(0, 120));
    }
    var errBody = data["nkoneps.com.response.ResponseError"];
    if (errBody) throw apiError(errBody.header.resultCode, errBody.header.resultMsg);
    var res = data.response || data;
    if (!res.header || res.header.resultCode !== "00") {
      throw apiError(res.header ? res.header.resultCode : "UNKNOWN", res.header ? res.header.resultMsg : String(text).slice(0, 120));
    }
    var body = res.body || {};
    var items = body.items || [];
    if (!Array.isArray(items)) items = items.item ? [].concat(items.item) : [];
    return { items: items, totalCount: Number(body.totalCount || 0) };
  }
  function apiError(code, msg) { var e = new Error("[" + code + "] " + msg); e.code = code; return e; }

  /** 오류 코드 → 담당자가 할 일 (조달청 OpenAPI 참고자료 1.3 「에러코드별 조치방안」 기준으로 풀어 씀) */
  var ERROR_ACTIONS = {
    "01": "나라장터 쪽 일시 장애입니다. 내일 자동으로 다시 조회합니다. 3일 넘게 계속되면 조달청 데이터관리팀(042-724-7685)에 문의",
    "02": "나라장터 쪽 일시 장애입니다. 내일 자동으로 다시 조회합니다",
    "04": "나라장터 쪽 일시 장애입니다. 내일 자동으로 다시 조회합니다",
    "05": "응답 시간 초과입니다. 내일 자동으로 다시 조회합니다",
    "06": "날짜 형식 오류 — API 사양이 바뀌었을 수 있습니다. 사용법 탭의 '코드를 고쳐야 할 때' 참고",
    "07": "조회 범위 초과 — API 사양(조회 기간 한도 등)이 바뀌었을 수 있습니다. 사용법 탭의 '코드를 고쳐야 할 때' 참고",
    "08": "필수값 누락 — API 사양이 바뀌었을 수 있습니다. 사용법 탭의 '코드를 고쳐야 할 때' 참고",
    "10": "인증키가 비어 있습니다. 스크립트 속성 G2B_SERVICE_KEY 확인",
    "11": "필수값 누락 — API 사양이 바뀌었을 수 있습니다. 사용법 탭의 '코드를 고쳐야 할 때' 참고",
    "12": "서비스 주소가 없거나 폐기됨 — 조달청이 새 버전 API 를 냈을 수 있습니다. 공공데이터포털에서 '나라장터 입찰공고정보서비스' 최신 버전 확인",
    "20": "활용 승인 전입니다. 공공데이터포털 마이페이지에서 승인 상태 확인(보통 1~3일)",
    "22": "하루 호출 한도 초과 — 내일 자동으로 이어서 조회합니다. 자주 나면 조회어 수를 줄이거나 포털에서 트래픽 변경 신청",
    "30": "등록되지 않은 인증키 — 스크립트 속성 G2B_SERVICE_KEY 에 포털의 '일반 인증키(Encoding)' 값을 그대로 넣었는지 확인",
    "31": "인증키 활용기간 만료 — 공공데이터포털 마이페이지에서 활용 연장 신청 후 승인되면 자동으로 다시 됩니다",
    "32": "등록되지 않은 IP/도메인 — 포털 활용신청 정보에서 IP 제한을 해제",
    "PARSE": "JSON 이 아닌 응답(대개 인증키 문제) — 스크립트 속성 G2B_SERVICE_KEY 확인",
  };
  function errorAction(code) { return ERROR_ACTIONS[code] || "알 수 없는 오류 — 사용법 탭의 '코드를 고쳐야 할 때' 참고"; }

  /** 구간 × 조회어 전체를 페이지 끝까지 조회. 실패한 조회는 errors 에 남기고 계속 진행 */
  function fetchAll(http, key, windows, queries) {
    var raw = [];
    var errors = [];
    var calls = 0;
    for (var w = 0; w < windows.length; w++) {
      for (var q = 0; q < queries.length; q++) {
        for (var page = 1; page <= MAX_PAGES; page++) {
          try {
            calls++;
            var r = parseResponse(http(listUrl(key, windows[w], queries[q], page)));
            for (var i = 0; i < r.items.length; i++) raw.push({ item: r.items[i], query: queries[q] });
            if (page * PAGE_SIZE >= r.totalCount || r.items.length === 0) break;
          } catch (e) {
            errors.push({ window: windows[w].bgn + "~" + windows[w].end, query: queries[q], page: page, code: e.code || "UNKNOWN", error: String(e.message || e) });
            break;
          }
        }
      }
    }
    return { raw: raw, errors: errors, calls: calls };
  }

  /** 공고번호 기준으로 합친다 — 차수가 가장 큰 것을 남기고, 걸린 조회어는 모두 기록 */
  function mergeItems(raw) {
    var map = {};
    var order = [];
    for (var i = 0; i < raw.length; i++) {
      var it = raw[i].item;
      var no = it.bidNtceNo;
      if (!map[no]) { map[no] = { item: it, queries: [] }; order.push(no); }
      else if (String(it.bidNtceOrd) > String(map[no].item.bidNtceOrd)) map[no].item = it;
      if (map[no].queries.indexOf(raw[i].query) < 0) map[no].queries.push(raw[i].query);
    }
    return order.map(function (no) { return map[no]; });
  }

  // ── 포함/제외 판정 ────────────────────────────────────────
  function findWord(text, words) {
    var t = String(text || "").toUpperCase();
    for (var i = 0; i < words.length; i++) {
      if (words[i] && t.indexOf(String(words[i]).toUpperCase()) >= 0) return words[i];
    }
    return null;
  }
  function trim(s) { return String(s || "").replace(/^\s+|\s+$/g, ""); }

  /** → { keep, reason } . reason 은 제외 사유(사람이 읽는 문장) */
  function classify(item, cfg) {
    var name = item.bidNtceNm || "";
    var cls = trim(item.pubPrcrmntMidClsfcNm);
    if (cfg.excludeClasses.indexOf(cls) >= 0) return { keep: false, reason: "제외 분류: " + cls };
    var ex = findWord(name, cfg.excludeWords);
    if (ex) return { keep: false, reason: "제외어: " + ex };
    if (cfg.includeClasses.indexOf(cls) >= 0) return { keep: true, reason: "포함 분류: " + cls };
    var a = findWord(name, cfg.includeA);
    var b = findWord(name, cfg.includeB);
    if (!a) return { keep: false, reason: "포함어(기술) 없음" };
    if (!b) return { keep: false, reason: "포함어(교육) 없음" };
    return { keep: true, reason: a + " + " + b };
  }

  // ── 첨부·기초금액 ─────────────────────────────────────────
  var RFP_DIV = ["과업지시서", "제안요청서"];
  // 실측 파일명: 제안요청서 / 제안 요청서 / 과업지시서 / 과업설명서 / 과업안내 / 과업내용서
  var RFP_NAME = /제안\s*요청서|과업\s*(지시|설명|안내|내용)|RFP/i;
  function isRfp(a) { return RFP_DIV.indexOf(a.docDiv) >= 0 || RFP_NAME.test(a.fileName); }

  /**
   * 첨부 = 첨부파일정보 + e발주 첨부(제안요청서). 둘 다 실패·0건이면 목록 응답의 공고규격파일 1~10 으로 대신한다.
   * 순번은 출처 접두어를 붙여 구분한다(A1 = 첨부파일정보 1번, E7 = e발주 7번, S1 = 공고규격서 1번).
   */
  function fetchAttachments(http, key, item) {
    var list = [];
    var calls = 0;
    try {
      calls++;
      var r = parseResponse(http(atchUrl(key, item.bidNtceNo, item.bidNtceOrd)));
      for (var i = 0; i < r.items.length; i++) {
        var a = r.items[i];
        list.push(normAtch(item, "A" + a.atchSno, a.atchDocDivNm, a.atchFileNm, a.atchFileUrl));
      }
    } catch (e) { /* 다음 경로 */ }
    try {
      calls++;
      var r2 = parseResponse(http(eorderUrl(key, item.bidNtceNo, item.bidNtceOrd)));
      for (var j = 0; j < r2.items.length; j++) {
        var b = r2.items[j];
        if (!b.eorderAtchFileNm) continue; // 파일명 없는 빈 슬롯이 함께 온다
        list.push(normAtch(item, "E" + b.atchSno, b.eorderDocDivNm, b.eorderAtchFileNm, b.eorderAtchFileUrl));
      }
    } catch (e) { /* 다음 경로 */ }
    if (!list.length) {
      for (var k = 1; k <= 10; k++) {
        if (item["ntceSpecFileNm" + k]) list.push(normAtch(item, "S" + k, "", item["ntceSpecFileNm" + k], item["ntceSpecDocUrl" + k]));
      }
    }
    return { list: list, calls: calls };
  }
  function normAtch(item, sno, docDiv, fileName, url) {
    var a = { bidNtceNo: item.bidNtceNo, bidNtceOrd: item.bidNtceOrd, atchSno: sno, docDiv: trim(docDiv), fileName: fileName || "", url: url || "" };
    a.rfp = isRfp(a);
    return a;
  }
  /** 대표 RFP 1개: 파일명이 '제안요청서'인 것 > 그 외 RFP 후보, 같은 순위면 hwp/hwpx 원본을 pdf 변환본보다 앞에 */
  function pickRfp(list) {
    function rank(a) { return (/제안\s*요청서|RFP/i.test(a.fileName) ? 0 : 2) + (/\.pdf$/i.test(a.fileName) ? 1 : 0); }
    var rfps = list.filter(function (a) { return a.rfp; });
    rfps.sort(function (x, y) { return rank(x) - rank(y); });
    return rfps[0] || null;
  }
  function fetchBasisAmount(http, key, item) {
    try {
      var r = parseResponse(http(bsisUrl(key, item.bidNtceNo, item.bidNtceOrd)));
      if (r.items.length) return { bssamt: r.items[0].bssamt || "", bssamtOpenDt: r.items[0].bssamtOpenDt || "" };
    } catch (e) { /* 공개 전이면 비어 있음 */ }
    return { bssamt: "", bssamtOpenDt: "" };
  }

  // ── 시트 행 ───────────────────────────────────────────────
  function num(v) { return v === "" || v === undefined || v === null || isNaN(Number(v)) ? "" : Number(v); }

  /** 「공고목록」 스크립트 컬럼(순서 고정). 이 뒤의 컬럼은 사람이 쓰는 칸 */
  var LIST_COLUMNS = [
    ["공고번호", function (c) { return c.item.bidNtceNo; }],
    ["차수", function (c) { return c.item.bidNtceOrd; }],
    ["공고상태", function (c) { return c.status; }],
    ["공고종류", function (c) { return c.item.ntceKindNm; }],
    ["공고명", function (c) { return c.item.bidNtceNm; }],
    ["공고기관", function (c) { return c.item.ntceInsttNm; }],
    ["수요기관", function (c) { return c.item.dminsttNm; }],
    ["분류", function (c) { return trim(c.item.pubPrcrmntMidClsfcNm); }],
    ["세부분류", function (c) { return trim(c.item.pubPrcrmntClsfcNm); }],
    ["계약방법", function (c) { return c.item.cntrctCnclsMthdNm; }],
    ["낙찰방법", function (c) { return c.item.sucsfbidMthdNm; }],
    ["게시일시", function (c) { return c.item.bidNtceDt; }],
    ["참가자격등록마감", function (c) { return c.item.bidQlfctRgstDt; }],
    ["입찰마감", function (c) { return c.item.bidClseDt; }],
    ["개찰일시", function (c) { return c.item.opengDt; }],
    ["추정가격", function (c) { return num(c.item.presmptPrce); }],
    // 사업금액 = 추정가격 + 부가세(나라장터 공고 화면의 '사업금액' 칸과 같음). API에 따로 없는 값이라 더해서 적는다.
    // 배정예산은 조달 수수료가 더해질 수 있어 사업금액과 다를 수 있다. 면세 공고는 부가세 0 → 추정가격 그대로.
    ["사업금액", function (c) {
      var p = num(c.item.presmptPrce);
      if (p === "") return "";
      var v = num(c.item.VAT);
      return p + (v === "" ? 0 : v);
    }],
    ["배정예산", function (c) { return num(c.item.asignBdgtAmt); }],
    ["기초금액", function (c) { return num(c.basis && c.basis.bssamt); }],
    ["공동수급", function (c) { return c.item.cmmnSpldmdMethdNm; }],
    ["업종제한", function (c) { return c.item.indstrytyLmtYn; }],
    ["공고상세URL", function (c) { return c.item.bidNtceDtlUrl; }],
    ["RFP파일명", function (c) { return c.rfp ? c.rfp.fileName : ""; }],
    ["RFP URL", function (c) { return c.rfp ? c.rfp.url : ""; }],
    ["이전공고번호", function (c) { return c.item.befBidBbancNo; }],
    ["변경사유", function (c) { return c.item.chgNtceRsn; }],
    ["매칭", function (c) { return c.reason + " (조회어: " + c.queries.join(", ") + ")"; }],
    ["최초수집", function (c) { return c.firstSeen; }],
    ["최종갱신", function (c) { return c.updatedAt; }],
  ];
  var HUMAN_COLUMNS = ["1차 검토(서하늘)", "메모", "대표 Go/No-go", "판단일"];
  var ATCH_COLUMNS = ["공고번호", "차수", "순번", "문서구분", "파일명", "URL", "RFP", "수집일"];
  var EXCL_COLUMNS = ["공고번호", "차수", "공고명", "공고기관", "분류", "게시일시", "입찰마감", "제외사유", "조회어", "공고상세URL", "수집일"];
  var LOG_COLUMNS = ["실행시각", "조회구간", "API호출", "조회건수", "공고(중복제거)", "통과", "제외", "신규", "변경", "마감처리", "오류"];

  function listRow(c) { return LIST_COLUMNS.map(function (col) { var v = col[1](c); return v === undefined || v === null ? "" : v; }); }
  function atchRows(list, stamp) { return list.map(function (a) { return [a.bidNtceNo, a.bidNtceOrd, a.atchSno, a.docDiv, a.fileName, a.url, a.rfp ? "Y" : "", stamp]; }); }
  function exclRow(m, reason, stamp) {
    var it = m.item;
    return [it.bidNtceNo, it.bidNtceOrd, it.bidNtceNm, it.ntceInsttNm, trim(it.pubPrcrmntMidClsfcNm), it.bidNtceDt, it.bidClseDt, reason, m.queries.join(", "), it.bidNtceDtlUrl, stamp];
  }
  /** 「공고상세」: 응답 필드 전체 + 기초금액. header 에 없는 필드는 뒤에 추가 */
  function detailRow(header, item, basis, stamp) {
    var rec = {};
    for (var k in item) rec[k] = item[k];
    rec.bssamt = basis ? basis.bssamt : "";
    rec.bssamtOpenDt = basis ? basis.bssamtOpenDt : "";
    rec._collectedAt = stamp;
    for (var f in rec) if (header.indexOf(f) < 0) header.push(f);
    return header.map(function (h) { var v = rec[h]; return v === undefined || v === null ? "" : String(v); });
  }

  // ── 신규/변경/마감 판정 ───────────────────────────────────
  var CHANGE_FIELDS = ["bidNtceOrd", "ntceKindNm", "bidClseDt", "opengDt", "presmptPrce", "asignBdgtAmt", "chgDt"];
  function changeSig(item) { return CHANGE_FIELDS.map(function (f) { return String(item[f] || ""); }).join("|"); }
  function isClosed(clseDt, nowStamp) { return !!clseDt && String(clseDt) < nowStamp; }
  /** 마감 판정 기준: 입찰마감, 없으면 개찰일시(협상에 의한 계약은 입찰마감이 비어 있는 경우가 많다) */
  function closeAt(item) { return item.bidClseDt || item.opengDt || ""; }

  /**
   * prev: 시트에 이미 있는 행 정보 { status, sig, firstSeen } 또는 null
   * 상태는 유지형(sticky): 신규·변경 표시는 다음 변경이나 마감 전까지 남는다
   */
  function decideStatus(item, prev, nowStamp) {
    var sig = changeSig(item);
    var changed = !!prev && prev.sig !== sig;
    var status;
    if (isClosed(closeAt(item), nowStamp)) status = "마감";
    else if (!prev) status = "신규";
    else if (changed) status = "변경";
    else status = prev.status === "변경" ? "변경" : "신규"; // 신규·변경만 유지, 그 밖의 값(마감 후 연장 등)은 신규로
    return { status: status, isNew: !prev, changed: changed, sig: sig };
  }

  function normalizeConfig(cfg) {
    var base = DEFAULT_CONFIG;
    cfg = cfg || {};
    var out = {};
    for (var k in base) out[k] = cfg[k] && cfg[k].length ? cfg[k] : base[k];
    if (cfg.includeClasses) out.includeClasses = cfg.includeClasses; // 빈 배열도 그대로 존중
    return out;
  }

  // ── 수집 실행 ─────────────────────────────────────────────
  /*
   * 표(table) 인터페이스 — 시트 탭 1개
   *   header() -> string[]          setHeader(string[])
   *   rows()   -> any[][] (헤더 제외)  update(i, values)  append(values[][])
   * Apps Script 는 시트로, 테스트·로컬은 메모리 표(memTable)로 구현한다.
   */
  function memTable(header, rows) {
    var h = (header || []).slice();
    var r = (rows || []).map(function (x) { return x.slice(); });
    return {
      header: function () { return h; },
      setHeader: function (x) { h = x.slice(); },
      rows: function () { return r; },
      update: function (i, v) { r[i] = v.slice(); },
      append: function (vs) { for (var i = 0; i < vs.length; i++) r.push(vs[i].slice()); },
    };
  }

  function ensureColumns(table, cols) {
    var h = table.header().slice();
    var changed = false;
    for (var i = 0; i < cols.length; i++) if (h.indexOf(cols[i]) < 0) { h.push(cols[i]); changed = true; }
    if (changed) table.setHeader(h);
    return h;
  }
  function renameColumn(table, from, to) {
    var h = table.header();
    var i = h.indexOf(from);
    if (i >= 0 && h.indexOf(to) < 0) { h = h.slice(); h[i] = to; table.setHeader(h); }
  }
  function indexBy(rows, col) {
    var m = {};
    for (var i = 0; i < rows.length; i++) { var k = String(rows[i][col] || ""); if (k) m[k] = i; }
    return m;
  }
  function str(v) {
    if (v === undefined || v === null) return "";
    if (Object.prototype.toString.call(v) === "[object Date]") return fmtStamp(v);
    return String(v);
  }
  /** 기존 행 위에 스크립트 컬럼만 덮어쓴다(사람 칸은 그대로) */
  function overlay(existing, header, colNames, values) {
    var row = existing ? existing.slice() : [];
    while (row.length < header.length) row.push("");
    for (var i = 0; i < colNames.length; i++) row[header.indexOf(colNames[i])] = values[i];
    return row;
  }
  function upsert(table, keyFn, rowsToWrite, stats) {
    var idx = {};
    var rows = table.rows();
    for (var i = 0; i < rows.length; i++) idx[keyFn(rows[i])] = i;
    var appends = [];
    for (var j = 0; j < rowsToWrite.length; j++) {
      var k = keyFn(rowsToWrite[j]);
      if (idx[k] !== undefined) {
        if (rows[idx[k]].map(str).join("\u0001") !== rowsToWrite[j].map(str).join("\u0001")) { table.update(idx[k], rowsToWrite[j]); if (stats) stats.updated++; }
      } else { idx[k] = -1; appends.push(rowsToWrite[j]); }
    }
    if (appends.length) table.append(appends);
    if (stats) stats.appended += appends.length;
  }

  /**
   * o = { http, key, config, from: Date, to: Date, now: Date,
   *       tables: { list, detail, atch, excl, log } }
   * → 실행 요약. 조회 오류가 있어도 받은 것까지는 기록한다(요약.errors 확인).
   */
  function runCollect(o) {
    var cfg = normalizeConfig(o.config);
    var nowStamp = fmtStamp(o.now);
    var T = o.tables;
    var windows = splitWindows(o.from, o.to);
    var fetched = fetchAll(o.http, o.key, windows, cfg.queries);
    var merged = mergeItems(fetched.raw);

    var listCols = LIST_COLUMNS.map(function (c) { return c[0]; });
    renameColumn(T.list, "수집상태", "공고상태"); // 2026-11-30 열 이름 변경 — 예전에 설치한 시트도 자동으로 바꾼다
    var lh = ensureColumns(T.list, listCols.concat(HUMAN_COLUMNS));
    var col = {}; for (var i = 0; i < lh.length; i++) col[lh[i]] = i;
    var listRows = T.list.rows();
    var listIdx = indexBy(listRows, col["공고번호"]);

    var dh = T.detail.header().slice();
    if (dh.indexOf("bidNtceNo") < 0) dh.unshift("bidNtceNo");
    var detailRows = T.detail.rows();
    var detailIdx = indexBy(detailRows, dh.indexOf("bidNtceNo"));
    function detailRec(i) { var r = detailRows[i], rec = {}; for (var k = 0; k < dh.length; k++) rec[dh[k]] = str(r[k]); return rec; }

    ensureColumns(T.atch, ATCH_COLUMNS);
    ensureColumns(T.excl, EXCL_COLUMNS);

    var s = { calls: fetched.calls, raw: fetched.raw.length, merged: merged.length, kept: 0, excluded: 0, isNew: 0, changed: 0, closed: 0, errors: fetched.errors.slice(), daily: [] };
    var touched = {};
    var listWrites = [], detailWrites = [], atchWrites = [], exclWrites = [];

    for (var m = 0; m < merged.length; m++) {
      var it = merged[m].item;
      var verdict = classify(it, cfg);
      if (!verdict.keep) { s.excluded++; exclWrites.push(exclRow(merged[m], verdict.reason, nowStamp)); continue; }
      var li = listIdx[it.bidNtceNo];
      var prevRow = li !== undefined ? listRows[li] : null;
      // 처음 볼 때 이미 마감된 공고는 목록에 넣지 않고 「제외공고」로(볼 필요 없음). 목록에 있다가 마감된 공고는 기록 보존을 위해 남긴다
      if (!prevRow && isClosed(closeAt(it), nowStamp)) {
        s.excluded++;
        s.closedOnArrival = (s.closedOnArrival || 0) + 1;
        exclWrites.push(exclRow(merged[m], "이미 마감(" + closeAt(it).slice(0, 16) + ") — " + verdict.reason, nowStamp));
        continue;
      }
      s.kept++;
      var di = detailIdx[it.bidNtceNo];
      var prevDetail = di !== undefined ? detailRec(di) : null;
      var prev = prevRow ? { status: str(prevRow[col["공고상태"]]), sig: prevDetail ? changeSig(prevDetail) : "", firstSeen: str(prevRow[col["최초수집"]]) } : null;
      var st = decideStatus(it, prev, nowStamp);
      if (st.isNew) s.isNew++;
      if (st.changed) s.changed++;

      var basis, rfp;
      // 첨부·기초금액은 새로 봤거나 바뀐 공고만 조회. 이미 마감된 공고는 건너뛴다(호출 수 절약 — Apps Script 6분 제한)
      if ((st.isNew || st.changed || !prevDetail) && st.status !== "마감") {
        var atts = fetchAttachments(o.http, o.key, it);
        s.calls += atts.calls;
        basis = fetchBasisAmount(o.http, o.key, it);
        s.calls += 1;
        rfp = pickRfp(atts.list);
        atchWrites = atchWrites.concat(atchRows(atts.list, nowStamp));
      } else if (prevRow) {
        basis = { bssamt: prevDetail ? prevDetail.bssamt || "" : "", bssamtOpenDt: prevDetail ? prevDetail.bssamtOpenDt || "" : "" };
        rfp = prevRow[col["RFP파일명"]] ? { fileName: str(prevRow[col["RFP파일명"]]), url: str(prevRow[col["RFP URL"]]) } : null;
      } else {
        basis = { bssamt: "", bssamtOpenDt: "" };
        rfp = null;
      }
      var c = { item: it, status: st.status, reason: verdict.reason, queries: merged[m].queries, basis: basis, rfp: rfp, firstSeen: prev && prev.firstSeen ? prev.firstSeen : nowStamp, updatedAt: nowStamp };
      var vals = listRow(c);
      if (prevRow) {
        // 최종갱신 외에 달라진 게 없으면 쓰지 않는다
        var cmpNew = vals.slice(0, -1).map(str).join("\u0001");
        var cmpOld = listCols.slice(0, -1).map(function (n) { return str(prevRow[col[n]]); }).join("\u0001");
        if (cmpNew !== cmpOld) listWrites.push({ i: li, row: overlay(prevRow, lh, listCols, vals) });
      } else {
        listWrites.push({ i: -1, row: overlay(null, lh, listCols, vals) });
      }
      touched[it.bidNtceNo] = true;
      // 날짜별 탭용: 이번 실행에서 새로 들어왔거나 바뀐, 마감 전 공고
      if ((st.isNew || st.changed) && st.status !== "마감") s.daily.push(vals);
      detailWrites.push(detailRow(dh, it, basis, nowStamp));
    }

    // 이번 조회에 안 걸린 기존 공고도 마감이 지나면 '마감'으로
    for (var r = 0; r < listRows.length; r++) {
      var no = str(listRows[r][col["공고번호"]]);
      if (!no || touched[no]) continue;
      var due = str(listRows[r][col["입찰마감"]]) || str(listRows[r][col["개찰일시"]]);
      if (str(listRows[r][col["공고상태"]]) !== "마감" && isClosed(due, nowStamp)) {
        var upd = listRows[r].slice();
        upd[col["공고상태"]] = "마감";
        upd[col["최종갱신"]] = nowStamp;
        listWrites.push({ i: r, row: upd });
        s.closed++;
      }
    }

    // 쓰기
    var appends = [];
    for (var w = 0; w < listWrites.length; w++) {
      if (listWrites[w].i >= 0) T.list.update(listWrites[w].i, listWrites[w].row);
      else appends.push(listWrites[w].row);
    }
    if (appends.length) T.list.append(appends);

    if (dh.length !== T.detail.header().length || dh.join() !== T.detail.header().join()) T.detail.setHeader(dh);
    var dk = dh.indexOf("bidNtceNo");
    upsert(T.detail, function (row) { return str(row[dk]); }, detailWrites);
    upsert(T.atch, function (row) { return str(row[0]) + "|" + str(row[1]) + "|" + str(row[2]); }, atchWrites);
    upsert(T.excl, function (row) { return str(row[0]); }, exclWrites);

    var byCode = {};
    s.errors.forEach(function (e) {
      var g = (byCode[e.code] = byCode[e.code] || { msg: e.error, queries: [], n: 0 });
      g.n++;
      if (g.queries.indexOf(e.query) < 0) g.queries.push(e.query);
    });
    var errText = Object.keys(byCode).map(function (c) { return byCode[c].msg + " ×" + byCode[c].n + " (조회어: " + byCode[c].queries.join(", ") + ") → " + errorAction(c); }).join("\n");
    s.errorText = errText;
    ensureColumns(T.log, LOG_COLUMNS);
    T.log.append([[nowStamp, windows.length ? windows[0].bgn + "~" + windows[windows.length - 1].end : "", s.calls, s.raw, s.merged, s.kept, s.excluded, s.isNew, s.changed, s.closed, errText]]);
    s.windows = windows;
    s.dailyHeader = listCols;
    return s;
  }

  // ── 낙찰결과(우리가 투찰한 공고의 개찰·낙찰) ──────────────────
  // 대상: 개찰일시가 지난 최근 RESULT_WINDOW_DAYS 일 공고 전부. 개찰 참가자 명단에 우리 사업자번호가 있으면 「낙찰결과」에 적는다.
  //       (대표 Go/No-go 칸은 실제로 아무도 적지 않아서 기준으로 쓰지 않음. 칸에 Go 가 있으면 기간·투찰 여부와 상관없이 적음)
  //       우리 투찰이 없는 공고는 「낙찰조회기록」에 한 줄만 남겨 다시 조회하지 않는다.
  // 조달청 나라장터 낙찰정보서비스 — 키는 입찰공고와 같은 포털 인증키(활용 신청 따로 필요)
  var SCS_BASE = "https://apis.data.go.kr/1230000/as/ScsbidInfoService";
  var OP_OPEN = "getOpengResultListInfoServc"; // 개찰 결과 목록: 진행상태·참가업체수
  var OP_RANK = "getOpengResultListInfoOpengCompt"; // 개찰 결과 업체별: 순위·투찰금액·사업자번호
  var OP_WIN = "getScsbidListSttusServc"; // 낙찰 현황: 낙찰자·낙찰금액
  var RANK_PAGE = 100;
  var RESULT_COLUMNS = ["공고번호", "차수", "공고명", "사업금액", "개찰일시", "진행상태", "참가업체수", "우리 개찰순위", "우리 투찰금액", "우리 투찰률", "우리 비고",
    "낙찰자", "낙찰자 사업자번호", "낙찰금액", "낙찰률", "최종낙찰일", "결과(초안)", "확인일시"];
  var RESULT_DONE = ["선정(추정)", "탈락(추정)", "유찰", "투찰 기록 없음"]; // 이 상태면 다시 조회하지 않음
  var GO_COLUMN = "대표 Go/No-go";
  var RESULT_WINDOW_DAYS = 30; // 개찰일시가 이 기간 안인 공고만 조회(나라장터 조회 횟수 제한)
  var CHECK_COLUMNS = ["공고번호", "공고명", "개찰일시", "조회 결과", "확인일시"];
  var CHECK_DONE = ["투찰 기록 없음", "유찰"];

  function scsUrl(op, key, no, extra) {
    var p = { serviceKey: key, type: "json", pageNo: 1, numOfRows: 10, inqryDiv: 4, bidNtceNo: no };
    for (var k in (extra || {})) p[k] = extra[k];
    return SCS_BASE + "/" + op + "?" + qs(p);
  }
  function digits(s) { return String(s || "").replace(/\D/g, ""); }
  function isGo(v) { return /^go/i.test(trim(v)); }

  /** 공고 1건의 개찰·낙찰을 조회해 「낙찰결과」 한 줄의 값으로 만든다(사업자번호로 우리 행을 찾음) */
  function fetchResult(http, key, bizno, no, needWinIfNotMine) {
    var calls = 0;
    var open = parseResponse(http(scsUrl(OP_OPEN, key, no))); calls++;
    var o = open.items[0] || {};
    var progress = o.progrsDivCdNm || "";
    var r = { progress: progress, bidders: num(o.prtcptCnum), mine: null, win: null, calls: 0 };
    if (!open.items.length) { r.calls = calls; return r; } // 아직 개찰 전
    if (bizno) {
      for (var page = 1; page <= 10 && !r.mine; page++) {
        var rk = parseResponse(http(scsUrl(OP_RANK, key, no, { inqryDiv: 1, numOfRows: RANK_PAGE, pageNo: page }))); calls++;
        for (var i = 0; i < rk.items.length; i++) if (digits(rk.items[i].prcbdrBizno) === bizno) { r.mine = rk.items[i]; break; }
        if (r.bidders === "" && rk.totalCount) r.bidders = rk.totalCount;
        if (page * RANK_PAGE >= rk.totalCount || !rk.items.length) break;
      }
    }
    if (r.mine || needWinIfNotMine !== false) { // 우리 투찰이 없고 Go 도 아니면 낙찰 현황은 묻지 않음(조회 1번 절약)
      var win = parseResponse(http(scsUrl(OP_WIN, key, no))); calls++;
      r.win = win.items[0] || null;
    }
    r.calls = calls;
    return r;
  }
  function resultDraft(r, bizno) {
    if (!r.progress) return "개찰 전";
    if (/유찰/.test(r.progress)) return "유찰";
    if (!bizno) return "사업자번호 미설정";
    if (r.win && digits(r.win.bidwinnrBizno)) return digits(r.win.bidwinnrBizno) === bizno ? "선정(추정)" : (r.mine ? "탈락(추정)" : "투찰 기록 없음");
    return r.mine ? "낙찰 대기" : "투찰 기록 없음";
  }

  /**
   * o = { http, key, bizno, now: Date, tables: { list, result, log } }
   * o.tables.checked(「낙찰조회기록」, 없어도 됨) — 우리 투찰이 없던 공고 기록
   * 「공고목록」에서 개찰일시가 지난 최근 30일 공고(또는 대표 Go/No-go = Go)를 조회해, 우리 투찰이 있으면 「낙찰결과」에 적는다.
   * 확정된 결과·우리 투찰 없음으로 확인된 공고는 다시 조회하지 않는다. 사업자번호가 없으면 Go 공고만 조회한다.
   * → { targets, checked, mine, notMine, updated, calls, errors[], errorText }
   */
  function runResults(o) {
    var T = o.tables;
    var bizno = digits(o.bizno);
    var nowStamp = fmtStamp(o.now);
    var fromStamp = fmtStamp(new Date(o.now.getTime() - RESULT_WINDOW_DAYS * 24 * 60 * 60 * 1000));
    var s = { targets: 0, checked: 0, mine: 0, notMine: 0, updated: 0, appended: 0, calls: 0, errors: [], errorText: "" };
    var lh = T.list.header();
    var c = function (name) { return lh.indexOf(name); };
    if (c("공고번호") < 0 || c("개찰일시") < 0) return s;
    ensureColumns(T.result, RESULT_COLUMNS);
    var done = {};
    if (T.checked) {
      var ch = ensureColumns(T.checked, CHECK_COLUMNS);
      T.checked.rows().forEach(function (row) { if (CHECK_DONE.indexOf(str(row[ch.indexOf("조회 결과")])) >= 0) done[str(row[ch.indexOf("공고번호")])] = true; });
    }
    var checks = [];
    var rh = T.result.header();
    var prev = {};
    T.result.rows().forEach(function (row) { prev[str(row[rh.indexOf("공고번호")])] = str(row[rh.indexOf("결과(초안)")]); });

    var writes = [];
    T.list.rows().forEach(function (row) {
      var no = str(row[c("공고번호")]);
      var openAt = str(row[c("개찰일시")]);
      var go = c(GO_COLUMN) >= 0 && isGo(row[c(GO_COLUMN)]);
      if (!no || !openAt || openAt > nowStamp) return;
      if (!go && (openAt < fromStamp || !bizno)) return; // 사업자번호 없으면 우리 투찰을 알아볼 수 없음
      s.targets++;
      if (RESULT_DONE.indexOf(prev[no]) >= 0 || (!go && done[no])) return;
      try {
        var r = fetchResult(o.http, o.key, bizno, no, go);
        s.calls += r.calls;
        s.checked++;
        if (!go && !r.mine) {
          // 개찰 전이면 내일 다시. 개찰이 끝났는데 명단에 우리가 없으면 한 줄 남기고 끝
          if (r.progress) {
            s.notMine++;
            checks.push([no, str(row[c("공고명")]), openAt, /유찰/.test(r.progress) ? "유찰" : "투찰 기록 없음", nowStamp]);
          }
          return;
        }
        if (r.mine) s.mine++;
        var m = r.mine || {};
        var w = r.win || {};
        var vals = {
          "공고번호": no, "차수": str(row[c("차수")]), "공고명": str(row[c("공고명")]),
          "사업금액": c("사업금액") >= 0 ? row[c("사업금액")] : "", "개찰일시": openAt,
          "진행상태": r.progress || "개찰 전", "참가업체수": r.bidders,
          "우리 개찰순위": num(m.opengRank), "우리 투찰금액": num(m.bidprcAmt), "우리 투찰률": num(m.bidprcrt), "우리 비고": m.rmrk || "",
          "낙찰자": w.bidwinnrNm || "", "낙찰자 사업자번호": w.bidwinnrBizno || "", "낙찰금액": num(w.sucsfbidAmt), "낙찰률": num(w.sucsfbidRate),
          "최종낙찰일": w.fnlSucsfDate || "", "결과(초안)": resultDraft(r, bizno), "확인일시": nowStamp,
        };
        writes.push(rh.map(function (h) { return vals[h] === undefined ? "" : vals[h]; }));
      } catch (e) {
        s.errors.push({ query: no, code: e.code || "UNKNOWN", error: String(e.message || e) });
      }
    });
    var key0 = rh.indexOf("공고번호");
    upsert(T.result, function (row) { return str(row[key0]); }, writes, s);
    if (T.checked && checks.length) {
      var ck = T.checked.header().indexOf("공고번호");
      var ch2 = T.checked.header();
      upsert(T.checked, function (row) { return str(row[ck]); }, checks.map(function (x) { return ch2.map(function (h) { return x[CHECK_COLUMNS.indexOf(h)] === undefined ? "" : x[CHECK_COLUMNS.indexOf(h)]; }); }), null);
    }

    s.errorText = s.errors.map(function (e) { return "낙찰정보 " + e.query + ": " + e.error + " → " + errorAction(e.code); }).join("\n");
    if (T.log) {
      var logCols = LOG_COLUMNS.concat(["낙찰조회"]);
      var h = ensureColumns(T.log, logCols);
      var rows = T.log.rows();
      if (rows.length) {
        var last = rows[rows.length - 1].slice();
        while (last.length < h.length) last.push("");
        last[h.indexOf("낙찰조회")] = "대상 " + s.targets + " · 조회 " + s.checked + " · 우리 투찰 " + s.mine + " · 투찰 없음 " + s.notMine + " · 새로 " + s.appended + " · 갱신 " + s.updated + (bizno ? "" : " · 사업자번호 미설정(Go 공고만)") + (s.errors.length ? " · 오류 " + s.errors.length : "");
        T.log.update(rows.length - 1, last);
      }
    }
    return s;
  }

  return {
    runResults: runResults, fetchResult: fetchResult, resultDraft: resultDraft, scsUrl: scsUrl, RESULT_COLUMNS: RESULT_COLUMNS, CHECK_COLUMNS: CHECK_COLUMNS, SCS_BASE: SCS_BASE,
    memTable: memTable, runCollect: runCollect, errorAction: errorAction, ERROR_ACTIONS: ERROR_ACTIONS,
    BASE: BASE, OP_LIST: OP_LIST, OP_ATCH: OP_ATCH, OP_BSIS: OP_BSIS,
    DEFAULT_CONFIG: DEFAULT_CONFIG, LIST_COLUMNS: LIST_COLUMNS, HUMAN_COLUMNS: HUMAN_COLUMNS,
    ATCH_COLUMNS: ATCH_COLUMNS, EXCL_COLUMNS: EXCL_COLUMNS, LOG_COLUMNS: LOG_COLUMNS,
    fmtApi: fmtApi, fmtStamp: fmtStamp, splitWindows: splitWindows,
    listUrl: listUrl, atchUrl: atchUrl, bsisUrl: bsisUrl, parseResponse: parseResponse,
    fetchAll: fetchAll, mergeItems: mergeItems, classify: classify, normalizeConfig: normalizeConfig,
    fetchAttachments: fetchAttachments, pickRfp: pickRfp, fetchBasisAmount: fetchBasisAmount,
    listRow: listRow, atchRows: atchRows, exclRow: exclRow, detailRow: detailRow,
    changeSig: changeSig, decideStatus: decideStatus, isClosed: isClosed, closeAt: closeAt, eorderUrl: eorderUrl,
  };
})();

if (typeof module === "object" && module.exports) module.exports = BidCore;


/*
 * Apps Script 전용 — 시트 입출력·메뉴·트리거·사용법 탭. build.mjs 가 core.cjs 뒤에 붙여 dist/Code.gs 를 만든다.
 * 설치·인수인계 절차는 bid-collector/README.md, 담당자용 안내는 시트의 「사용법」 탭.
 */
var TAB = { guide: "사용법", list: "공고목록", detail: "공고상세", atch: "첨부파일", excl: "제외공고", log: "수집로그", kw: "키워드", result: "낙찰결과", checked: "낙찰조회기록" };
var PROP_KEY = "G2B_SERVICE_KEY";
var PROP_BIZNO = "COMPANY_BIZNO"; // 우리 회사 사업자번호 — 「낙찰결과」에서 우리 순위·투찰 금액을 찾는 데 씀
var PROP_LAST = "LAST_COLLECTED_AT";
var PROP_OWNER = "TRIGGER_OWNER";
var PROP_OWNER_AT = "TRIGGER_INSTALLED_AT";
var BACKFILL_DAYS = 28; // 첫 실행 때 채우는 기간
var OVERLAP_DAYS = 1; // 이어서 조회할 때 겹치는 기간(늦게 올라온 공고 대비)
var DAILY_HOUR = 8; // 매일 자동 수집 시각(프로젝트 시간대 기준). 구글은 이 시각부터 1시간 안에 실행한다
var DAILY_KEEP_DAYS = 7; // 날짜별 탭(신규_YYYY-MM-DD)은 오늘 포함 최근 7일치만 남긴다
var DAILY_PREFIX = "신규_";
var EXCL_KEEP_DAYS = 7; // 「제외공고」는 수집일(마지막으로 조회된 날) 기준 오늘 포함 최근 7일치만 남긴다
var STALE_DAYS = 2; // 이 기간 넘게 성공한 수집이 없으면 시트를 열 때 경고
var DAY_MS = 24 * 60 * 60 * 1000;
var AMOUNT_COLS = ["추정가격", "사업금액", "배정예산", "기초금액"];
var RESULT_AMOUNT_COLS = ["사업금액", "우리 투찰금액", "낙찰금액"];
var SCRIPT_COLS = BidCore.LIST_COLUMNS.map(function (c) { return c[0]; });

var KW_LABELS = [
  ["queries", "조회어", "API 에 보내는 단어. 공고명에 이 글자가 그대로 들어간 공고만 온다(띄어쓰기 포함)"],
  ["includeA", "포함(기술)", "공고명에 이 중 하나가 있어야 통과"],
  ["includeB", "포함(교육)", "공고명에 이 중 하나도 있어야 통과"],
  ["includeClasses", "포함분류", "이 분류는 포함어 없이 통과(제외 규칙은 적용)"],
  ["excludeClasses", "제외분류", "공공조달 중분류가 이 값이면 제외"],
  ["excludeWords", "제외어", "공고명에 이 글자가 있으면 제외"],
];

// ── 메뉴 ──────────────────────────────────────────────────
function onOpen() {
  // 편집기에서 직접 실행하면 메뉴를 붙일 화면이 없어 getUi() 가 실패한다 → 안내만 남기고 넘어간다
  var ui;
  try { ui = SpreadsheetApp.getUi(); } catch (e) {
    console.log("onOpen 은 시트를 열 때 자동 실행됩니다. 편집기에서는 setup → collect 를 실행하세요.");
    return;
  }
  ui.createMenu("공고 수집")
    .addItem("지금 수집", "collect")
    .addItem("상태 확인", "showStatus")
    .addSeparator()
    .addItem("자동 수집을 내 계정으로 켜기(매일 오전 " + DAILY_HOUR + "시)", "installDailyTrigger")
    .addItem("내 계정의 자동 수집 끄기", "removeTriggers")
    .addSeparator()
    .addItem("처음 설정(탭 만들기)", "setup")
    .addToUi();
  // 멈춤 경고 — 단순 트리거라 권한 없이 속성만 읽는다
  try {
    var last = PropertiesService.getScriptProperties().getProperty(PROP_LAST);
    if (last && Date.now() - new Date(last).getTime() > STALE_DAYS * DAY_MS) {
      SpreadsheetApp.getActive().toast(
        "마지막 수집이 " + Math.floor((Date.now() - new Date(last).getTime()) / DAY_MS) + "일 전입니다. 「수집로그」의 오류 칸과 「사용법」 탭 '문제가 생기면'을 확인하세요.",
        "⚠ 자동 수집이 멈춘 것 같습니다", 15);
    }
  } catch (e) { /* 경고는 보조 기능 */ }
}

/** 탭·헤더·서식·보호·기본 키워드·사용법을 만든다. 이미 있는 탭은 건드리지 않는다 */
function setup() {
  var ss = activeSheet();
  writeGuide(ss);
  var list = getOrCreate(ss, TAB.list);
  if (list.getLastRow() === 0) {
    var h = SCRIPT_COLS.concat(BidCore.HUMAN_COLUMNS);
    list.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight("bold");
    list.getRange(1, 1, 1, SCRIPT_COLS.length).setBackground("#e8eaed"); // 회색 = 스크립트 칸
    list.getRange(1, SCRIPT_COLS.length + 1, 1, BidCore.HUMAN_COLUMNS.length).setBackground("#fff2cc"); // 노랑 = 사람 칸
    list.setFrozenRows(1);
    list.setFrozenColumns(5);
    list.getRange(1, 1, list.getMaxRows(), SCRIPT_COLS.length).protect().setWarningOnly(true)
      .setDescription("스크립트가 매일 덮어쓰는 칸입니다. 메모는 오른쪽 노란 칸에 쓰세요.");
  }
  [[TAB.detail, ["bidNtceNo"]], [TAB.atch, BidCore.ATCH_COLUMNS], [TAB.excl, BidCore.EXCL_COLUMNS], [TAB.log, BidCore.LOG_COLUMNS], [TAB.result, BidCore.RESULT_COLUMNS], [TAB.checked, BidCore.CHECK_COLUMNS]].forEach(function (x) {
    var sh = getOrCreate(ss, x[0]);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, x[1].length).setValues([x[1]]).setFontWeight("bold");
      sh.setFrozenRows(1);
      sh.protect().setWarningOnly(true).setDescription("스크립트가 기록하는 탭입니다. 보기만 하세요.");
    }
  });
  var kw = getOrCreate(ss, TAB.kw);
  if (kw.getLastRow() === 0) {
    var rows = [["구분", "값", "사용(Y/N)", "설명"]];
    KW_LABELS.forEach(function (l) {
      BidCore.DEFAULT_CONFIG[l[0]].forEach(function (v, i) { rows.push([l[1], v, "Y", i === 0 ? l[2] : ""]); });
    });
    kw.getRange(1, 1, rows.length, 4).setNumberFormat("@").setValues(rows);
    kw.getRange(1, 1, 1, 4).setFontWeight("bold");
    kw.setFrozenRows(1);
  }
  ss.toast("탭 준비 완료. 스크립트 속성에 " + PROP_KEY + " 를 넣은 뒤 [지금 수집]을 누르세요.", "공고 수집", 8);
}

function collect() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10 * 1000)) return; // 다른 실행이 진행 중(자동 수집 계정이 둘이어도 중복 기록되지 않음)
  var s, r;
  try {
    var ss = activeSheet();
    if (!ss.getSheetByName(TAB.list) || !ss.getSheetByName(TAB.result) || !ss.getSheetByName(TAB.checked)) setup(); // 「낙찰결과」·「낙찰조회기록」 없이 설치된 시트도 탭을 만든다(있는 탭은 그대로)
    var props = PropertiesService.getScriptProperties();
    var key = props.getProperty(PROP_KEY);
    if (!key) throw new Error("스크립트 속성 " + PROP_KEY + " 가 비어 있습니다. 「사용법」 탭 '인증키 넣기/바꾸기' 참고.");

    var now = new Date();
    var last = props.getProperty(PROP_LAST);
    var earliest = now.getTime() - BACKFILL_DAYS * DAY_MS;
    var from = new Date(Math.max(earliest, last ? new Date(last).getTime() - OVERLAP_DAYS * DAY_MS : earliest));

    var http = function (url) { return UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true }).getContentText("UTF-8"); };
    var tables = {
      list: sheetTable(ss.getSheetByName(TAB.list), { scriptCols: SCRIPT_COLS, amountCols: AMOUNT_COLS, links: [["RFP파일명", "RFP URL"], ["공고명", "공고상세URL"]] }),
      detail: sheetTable(ss.getSheetByName(TAB.detail), {}),
      atch: sheetTable(ss.getSheetByName(TAB.atch), { links: [["RFP", "URL"], ["파일명", "URL"]] }),
      excl: sheetTable(ss.getSheetByName(TAB.excl), { links: [["공고명", "공고상세URL"]] }),
      log: sheetTable(ss.getSheetByName(TAB.log), {}),
    };
    // 예전 버전이 수식으로 잘못 쓴 칸(예: "=공고서_….hwp" → #ERROR!)을 글자로 되돌린다. 공고목록은 스크립트 칸만
    repairFormulas(ss.getSheetByName(TAB.list), SCRIPT_COLS);
    [TAB.detail, TAB.atch, TAB.excl].forEach(function (n) { repairFormulas(ss.getSheetByName(n), null); });
    s = BidCore.runCollect({ http: http, key: key, config: readConfig(ss), from: from, to: now, now: now, tables: tables });
    // 우리가 투찰한 공고의 개찰·낙찰 결과(낙찰정보서비스, 사업자번호로 찾음). 실패해도 공고 수집 결과는 이미 기록됨
    tables.result = sheetTable(ss.getSheetByName(TAB.result), { amountCols: RESULT_AMOUNT_COLS });
    tables.checked = sheetTable(ss.getSheetByName(TAB.checked), {});
    r = BidCore.runResults({ http: http, key: key, bizno: props.getProperty(PROP_BIZNO) || "", now: now, tables: tables });
    writeDailyTab(ss, s, now);
    pruneDailyTabs(ss, now);
    pruneExcluded(ss, now);
    // 오류가 없을 때만 다음 시작점을 옮긴다(실패한 구간은 다음 실행에서 다시 조회)
    if (!s.errors.length) props.setProperty(PROP_LAST, now.toISOString());
    writeStatus(ss);
    ss.toast("통과 " + s.kept + " · 신규 " + s.isNew + " · 변경 " + s.changed + " · 마감 " + s.closed + (s.errors.length ? " · 오류 " + s.errors.length + "(수집로그 확인)" : "") + (r && r.checked ? " · 낙찰결과 조회 " + r.checked : ""), "공고 수집 완료", 8);
  } finally {
    lock.releaseLock();
  }
  // 오류가 있으면 실패로 끝낸다 → 구글이 자동 수집 계정으로 실패 알림 메일을 보낸다(받은 결과는 이미 기록됨)
  var errs = (s && s.errors.length ? "공고 수집 중 오류 " + s.errors.length + "건\n" + s.errorText : "") + (r && r.errors.length ? (s && s.errors.length ? "\n" : "") + "낙찰결과 조회 오류 " + r.errors.length + "건\n" + r.errorText : "");
  if (errs) throw new Error(errs);
}

function installDailyTrigger() {
  removeTriggers();
  ScriptApp.newTrigger("collect").timeBased().everyDays(1).atHour(DAILY_HOUR).create();
  var props = PropertiesService.getScriptProperties();
  props.setProperty(PROP_OWNER, currentUser());
  props.setProperty(PROP_OWNER_AT, new Date().toISOString());
  writeStatus(activeSheet());
  activeSheet().toast("매일 오전 " + DAILY_HOUR + "시~" + (DAILY_HOUR + 1) + "시 사이에 " + currentUser() + " 계정으로 수집합니다. 이전 담당자는 자기 계정에서 [내 계정의 자동 수집 끄기]를 눌러 주세요.", "자동 수집 켜짐", 10);
}
/** 실행한 사람 계정의 트리거만 지울 수 있다(구글 정책). 다른 사람 것은 그 사람이 직접 끈다 */
function removeTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "collect") ScriptApp.deleteTrigger(t); });
}

function showStatus() {
  var p = PropertiesService.getScriptProperties();
  var mine = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === "collect"; }).length;
  var lines = [
    "마지막 성공 수집: " + fmtLocal(p.getProperty(PROP_LAST)),
    "자동 수집 계정(마지막으로 켠 사람): " + (p.getProperty(PROP_OWNER) || "없음") + " · " + fmtLocal(p.getProperty(PROP_OWNER_AT)),
    "내 계정의 자동 수집: " + (mine ? "켜짐" : "꺼짐"),
    "인증키: " + (p.getProperty(PROP_KEY) ? "입력됨" : "비어 있음"),
    "회사 사업자번호(낙찰결과용): " + (p.getProperty(PROP_BIZNO) ? "입력됨" : "비어 있음 — 「사용법」 탭 '낙찰결과' 참고"),
  ];
  try {
    var ui = SpreadsheetApp.getUi();
    ui.alert("공고 수집 상태", lines.join("\n"), ui.ButtonSet.OK);
  } catch (e) {
    console.log(lines.join("\n")); // 편집기에서 실행하면 실행 로그에 표시
  }
}

// ── 사용법 탭 ─────────────────────────────────────────────
var GUIDE = [
  ["나라장터 공고 자동 수집 — 담당자 안내", ""],
  ["", ""],
  ["■ 현재 상태", ""],
  ["마지막 성공 수집", ""],
  ["자동 수집 계정", ""],
  ["", ""],
  ["■ 매일 하는 일", ""],
  ["1", "오늘 볼 공고는 「신규_오늘날짜」 탭(예: 신규_2026-12-01)에 있습니다. 매일 오전 8시~9시 사이에 그날 새로 들어오거나 바뀐 마감 전 공고만 모아 만듭니다. 날짜별 탭은 최근 7일치만 남고 자동으로 지워집니다."],
  ["", "전체 누적 목록과 검토 기록은 「공고목록」 탭에 있습니다(공고상태 '신규'·'변경'으로 필터 가능)."],
  ["2", "검토 결과는 「공고목록」 오른쪽 노란 칸(1차 검토·메모·대표 Go/No-go·판단일)에만 씁니다. 회색 칸과 날짜별 탭은 스크립트가 매일 다시 씁니다."],
  ["3", "Claude 에서: \"공고 수집 시트에서 이번 주 신규 공고를 정리해 줘\" (Drive 커넥터가 이 시트를 읽습니다)"],
  ["", ""],
  ["■ 낙찰결과(우리가 투찰한 공고)", ""],
  ["무엇", "매일 수집 때, 개찰일시가 지난 최근 30일 공고의 개찰 참가자 명단에서 회사 사업자번호를 찾습니다. 우리가 투찰한 공고면 「낙찰결과」 탭에 결과를 적습니다(참가 업체 수, 우리 개찰순위·투찰금액, 낙찰자·낙찰금액, 결과 초안). 따로 표시할 칸은 없습니다."],
  ["투찰 없음", "개찰이 끝났는데 명단에 우리가 없는 공고는 「낙찰조회기록」에 한 줄만 남기고 다시 조회하지 않습니다. 나라장터에서 확인이 안 되는 결과는 성과 환류 Skill이 서하늘님께 묻습니다."],
  ["대표 Go", "「공고목록」 '대표 Go/No-go' 칸에 Go 라고 적은 공고는 기간·투찰 여부와 상관없이 「낙찰결과」에 적습니다(선택 — 안 적어도 됩니다)."],
  ["결과(초안)", "선정(추정)·탈락(추정)은 낙찰자 사업자번호로 판단한 초안입니다. 협상계약은 개찰순위(가격 순)와 최종 결과가 다를 수 있으니 결과 통보로 확인하세요. 선정·탈락·유찰·투찰 기록 없음이 되면 다시 조회하지 않습니다(다시 보려면 그 줄을 지우세요)."],
  ["처음 1번", "스크립트 속성에 COMPANY_BIZNO = 회사 사업자번호(숫자만 10자리)를 넣습니다. 넣는 곳은 아래 '인증키 넣기/바꾸기'와 같습니다. 비어 있으면 우리 투찰을 찾을 수 없어 Go 라고 적은 공고만 조회합니다('사업자번호 미설정')."],
  ["인증키", "같은 인증키로 공공데이터포털 '조달청_나라장터 낙찰정보서비스'도 활용 신청돼 있어야 합니다(오류 코드 20·30이면 확인)."],
  ["", ""],
  ["■ 키워드 바꾸기", ""],
  ["추가", "「키워드」 탭 맨 아래에 줄을 추가합니다. 구분은 조회어·포함(기술)·포함(교육)·포함분류·제외분류·제외어 중 하나."],
  ["잠시 끄기", "사용(Y/N) 칸을 N 으로. 지우지 않아도 됩니다."],
  ["빠진 공고 점검", "「제외공고」 탭(최근 7일치만 보관)의 제외사유를 가끔 훑어보고, 잘못 빠진 공고가 있으면 해당 제외어를 N 으로 바꿉니다. 다음 수집부터 반영."],
  ["주의", "조회어는 공고명에 글자가 그대로 들어간 것만 찾습니다. 'AI 교육'처럼 띄어 쓴 두 단어는 거의 안 걸리니 'AI', '교육'으로 나눠 넣으세요."],
  ["", ""],
  ["■ 담당자가 바뀔 때(인수인계)", ""],
  ["1", "새 담당자: 메뉴 [공고 수집 → 자동 수집을 내 계정으로 켜기] → 권한 승인 화면에서 허용."],
  ["2", "이전 담당자: 자기 계정으로 시트를 열고 [내 계정의 자동 수집 끄기]. 안 꺼도 중복 기록은 안 되지만, 실패 알림 메일이 그 사람에게 갑니다."],
  ["3", "인증키는 회사 공용 포털 계정 것이면 그대로 둡니다. 개인 계정으로 발급된 키라면 회사 공용 계정으로 공공데이터포털(data.go.kr)의 '조달청_나라장터 입찰공고정보서비스'를 활용신청한 뒤 → 아래 '인증키 넣기/바꾸기'."],
  ["4", "메뉴 [상태 확인]으로 자동 수집 계정과 마지막 수집 시각을 확인합니다."],
  ["", ""],
  ["■ 인증키 넣기/바꾸기", ""],
  ["1", "메뉴 [확장 프로그램 → Apps Script] → 왼쪽 톱니(프로젝트 설정) → 맨 아래 '스크립트 속성'."],
  ["2", "속성 G2B_SERVICE_KEY 의 값에 공공데이터포털 마이페이지의 '일반 인증키(Encoding)'를 그대로 붙여 넣고 저장."],
  ["3", "시트로 돌아와 [지금 수집]. 인증키 활용기간(보통 2년)이 끝나기 전에 포털에서 연장 신청하세요."],
  ["", ""],
  ["■ 문제가 생기면", ""],
  ["멈춤 경고", "시트를 열 때 '자동 수집이 멈춘 것 같습니다'가 뜨면 「수집로그」 맨 아래 줄의 오류 칸을 봅니다. 오류 칸에 할 일이 같이 적혀 있습니다."],
  ["실패 메일", "자동 수집 계정으로 구글의 '실행 실패' 메일이 오면 같은 방법으로 「수집로그」를 확인합니다."],
  ["일시 장애", "오류 코드 01·02·04·05·22 는 대개 다음 날 자동으로 이어서 조회됩니다. 실패한 기간은 다음 성공 때 다시 채워집니다."],
  ["인증키", "오류 코드 10·20·30·31·32·PARSE 는 인증키 문제입니다 → '인증키 넣기/바꾸기'."],
  ["", ""],
  ["■ 코드를 고쳐야 할 때", ""],
  ["언제", "오류 코드 06·07·08·11·12 가 계속 나면 조달청이 API 사양을 바꾼 것일 수 있습니다(예: 2026-11-10 조회 기간 1개월 → 7일)."],
  ["1", "[확장 프로그램 → Apps Script]에서 Code.gs 전체를 복사합니다."],
  ["2", "Claude 에 Code.gs, 「수집로그」 오류 칸 내용, 공공데이터포털의 최신 'OpenAPI 참고자료'(docx)를 함께 주고 \"이 오류가 안 나게 Code.gs 를 고쳐 줘. 시트 구조와 사람 칸은 바꾸지 마\"라고 요청합니다."],
  ["3", "받은 코드로 Code.gs 전체를 바꾸고 저장 → [지금 수집]으로 확인합니다. 원래 코드는 메모장 등에 백업해 두세요."],
  ["", ""],
  ["■ 하지 말 것", ""],
  ["-", "탭 이름 바꾸기, 「공고목록」 회색 칸의 열 이름 바꾸기·삭제(열 순서 바꾸기나 중간에 열 끼워 넣기는 괜찮습니다)."],
  ["-", "「공고상세」「첨부파일」「제외공고」「수집로그」「낙찰결과」「낙찰조회기록」과 날짜별 「신규_…」 탭 편집(보기만). 날짜별 탭 이름도 바꾸지 마세요(7일 지나면 자동 삭제)."],
];

function writeGuide(ss) {
  var sh = ss.getSheetByName(TAB.guide);
  if (!sh) { sh = ss.insertSheet(TAB.guide, 0); }
  sh.clear();
  sh.getRange(1, 1, GUIDE.length, 2).setNumberFormat("@").setValues(GUIDE).setVerticalAlignment("top").setWrap(true);
  sh.setColumnWidth(1, 140);
  sh.setColumnWidth(2, 720);
  sh.getRange(1, 1).setFontSize(14).setFontWeight("bold");
  GUIDE.forEach(function (r, i) { if (String(r[0]).indexOf("■") === 0) sh.getRange(i + 1, 1).setFontWeight("bold"); });
  writeStatus(ss);
}
function writeStatus(ss) {
  var sh = ss.getSheetByName(TAB.guide);
  if (!sh) return;
  var p = PropertiesService.getScriptProperties();
  sh.getRange(4, 2, 2, 1).setValues([[fmtLocal(p.getProperty(PROP_LAST))], [(p.getProperty(PROP_OWNER) || "아직 없음 — 메뉴 [자동 수집을 내 계정으로 켜기]") + (p.getProperty(PROP_OWNER_AT) ? " · " + fmtLocal(p.getProperty(PROP_OWNER_AT)) + " 설정" : "")]]);
}

// ── 날짜별 탭 ─────────────────────────────────────────────
function dailyName(date) { return DAILY_PREFIX + BidCore.fmtStamp(date).slice(0, 10); }

/**
 * 「신규_YYYY-MM-DD」: 그날 새로 들어왔거나 바뀐 마감 전 공고만. 같은 날 여러 번 돌면 공고번호로 합친다.
 * 이 탭은 매번 다시 쓰는 보기용이다 — 메모는 「공고목록」의 노란 칸에.
 */
function writeDailyTab(ss, s, now) {
  var name = dailyName(now);
  var header = s.dailyHeader;
  var sh = ss.getSheetByName(name);
  var byNo = {}, order = [];
  if (sh && sh.getLastRow() >= 2) {
    var w = sh.getLastColumn();
    var oldHeader = sh.getRange(1, 1, 1, w).getValues()[0].map(String);
    sh.getRange(2, 1, sh.getLastRow() - 1, w).getValues().forEach(function (r) {
      var rec = {}; oldHeader.forEach(function (h, i) { rec[h === "수집상태" ? "공고상태" : h] = r[i]; }); // 예전 열 이름
      var no = String(rec["공고번호"] || "");
      if (!no || !rec["공고명"]) return; // '새 공고 없음' 안내 줄(공고번호 칸에 문구만 있고 공고명이 비어 있음)
      byNo[no] = header.map(function (h) { return rec[h] === undefined ? "" : rec[h]; });
      order.push(no);
    });
  }
  s.daily.forEach(function (v) {
    var no = String(v[0]);
    if (!byNo[no]) order.push(no);
    byNo[no] = v;
  });
  if (!sh) {
    var list = ss.getSheetByName(TAB.list);
    sh = ss.insertSheet(name, list ? list.getIndex() : 0); // 「공고목록」 바로 오른쪽
    sh.protect().setWarningOnly(true).setDescription("매일 다시 쓰는 보기용 탭입니다. 메모는 「공고목록」 노란 칸에 쓰세요.");
  }
  sh.clear();
  var t = sheetTable(sh, { amountCols: AMOUNT_COLS, links: [["RFP파일명", "RFP URL"], ["공고명", "공고상세URL"]] });
  t.setHeader(header);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(5);
  var rows = order.map(function (no) { return byNo[no]; });
  if (rows.length) t.append(rows);
  else sh.getRange(2, 1).setValue("오늘(" + name.slice(DAILY_PREFIX.length) + ") 새로 들어오거나 바뀐 공고가 없습니다. 누적 목록은 「공고목록」 탭.");
  return rows.length;
}

/** 오늘 포함 최근 DAILY_KEEP_DAYS 일보다 오래된 날짜별 탭을 지운다(공고목록 내용은 그대로) */
function pruneDailyTabs(ss, now) {
  var cutoff = dailyName(new Date(now.getTime() - (DAILY_KEEP_DAYS - 1) * DAY_MS)); // 이 이름보다 앞이면 삭제
  var re = new RegExp("^" + DAILY_PREFIX + "\\d{4}-\\d{2}-\\d{2}$");
  var removed = 0;
  ss.getSheets().forEach(function (sh) {
    var n = sh.getName();
    if (re.test(n) && n < cutoff) { ss.deleteSheet(sh); removed++; }
  });
  return removed;
}

/** 「제외공고」에서 수집일이 최근 EXCL_KEEP_DAYS 일보다 오래된 행을 지운다(키워드 점검용이라 최근 것만 있으면 된다) */
function pruneExcluded(ss, now) {
  var sh = ss.getSheetByName(TAB.excl);
  if (!sh || sh.getLastRow() < 2) return 0;
  var w = sh.getLastColumn();
  var header = sh.getRange(1, 1, 1, w).getValues()[0].map(String);
  var dc = header.indexOf("수집일");
  if (dc < 0) return 0;
  var cutoff = BidCore.fmtStamp(new Date(now.getTime() - (EXCL_KEEP_DAYS - 1) * DAY_MS)).slice(0, 10);
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, w).getValues();
  var keep = rows.filter(function (r) {
    var v = r[dc];
    var d = Object.prototype.toString.call(v) === "[object Date]" ? BidCore.fmtStamp(v) : String(v || "");
    return !d || d.slice(0, 10) >= cutoff; // 수집일이 비어 있으면(손으로 넣은 줄 등) 남긴다
  });
  var removed = rows.length - keep.length;
  if (!removed) return 0;
  sh.getRange(2, 1, rows.length, w).clearContent();
  if (keep.length) sheetTable(sh, { links: [["공고명", "공고상세URL"]] }).append(keep);
  return removed;
}

// ── 내부 ──────────────────────────────────────────────────
/** 이 스크립트가 붙어 있는 시트. 시트 밖(script.google.com 독립 프로젝트)에서 만들면 null 이라 안내 오류를 낸다 */
function activeSheet() {
  var ss = SpreadsheetApp.getActive();
  if (!ss) throw new Error("이 스크립트가 구글 시트에 붙어 있지 않습니다. 시트를 연 뒤 [확장 프로그램 → Apps Script]로 새 프로젝트를 열어 Code.gs 를 붙여 넣고, 스크립트 속성 G2B_SERVICE_KEY 도 다시 넣어 주세요.");
  return ss;
}
/** 스크립트가 쓰는 칸에 들어간 수식을 원래 글자로 바꾼다. colNames 가 있으면 그 이름의 열만(사람 칸의 수식은 보존) */
function repairFormulas(sh, colNames) {
  if (!sh || sh.getLastRow() < 2) return 0;
  var w = sh.getLastColumn();
  var header = sh.getRange(1, 1, 1, w).getValues()[0].map(String);
  var formulas = sh.getRange(2, 1, sh.getLastRow() - 1, w).getFormulas();
  var fixed = 0;
  for (var r = 0; r < formulas.length; r++) {
    for (var c = 0; c < w; c++) {
      if (!formulas[r][c]) continue;
      if (colNames && colNames.indexOf(header[c]) < 0) continue;
      sh.getRange(r + 2, c + 1).setNumberFormat("@").setValue("'" + formulas[r][c]);
      fixed++;
    }
  }
  return fixed;
}
function getOrCreate(ss, name) { return ss.getSheetByName(name) || ss.insertSheet(name); }
function fmtLocal(iso) { return iso ? BidCore.fmtStamp(new Date(iso)).slice(0, 16) : "없음"; }
function currentUser() {
  try { return Session.getEffectiveUser().getEmail() || "(이메일 확인 불가 계정)"; } catch (e) { return "(이메일 확인 불가 계정)"; }
}

/** 「키워드」 탭 → 설정. 사용=N 인 줄은 건너뛴다. 탭이 비면 core 기본값 */
function readConfig(ss) {
  var sh = ss.getSheetByName(TAB.kw);
  if (!sh || sh.getLastRow() < 2) return null;
  var byLabel = {};
  KW_LABELS.forEach(function (l) { byLabel[l[1]] = l[0]; });
  var cfg = { queries: [], includeA: [], includeB: [], includeClasses: [], excludeClasses: [], excludeWords: [] };
  sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach(function (r) {
    var k = byLabel[String(r[0]).trim()];
    var v = String(r[1]).trim();
    if (k && v && String(r[2]).trim().toUpperCase() !== "N") cfg[k].push(v);
  });
  return cfg;
}

/**
 * 시트 탭 → core 의 표 인터페이스.
 * opts.scriptCols: 기존 행을 고칠 때 이 이름의 열만 쓴다(열 위치가 아니라 이름 기준 — 담당자가 열을 옮기거나 끼워 넣어도 사람 칸·수식은 안전)
 * opts.amountCols: 숫자(#,##0)로 둘 열. 나머지는 텍스트(@) — '000' 차수·날짜 문자열이 자동 변환되지 않게
 */
function sheetTable(sh, opts) {
  var header = null, rows = null;
  // '=' '+' '-' 로 시작하는 문자열은 시트가 수식으로 해석한다(예: 파일명 "=공고서_….hwp" → #ERROR!) → 앞에 ' 를 붙여 글자로 저장
  function safe(v) { return typeof v === "string" && /^[=+\-]/.test(v) ? "'" + v : v; }
  /** opts.links = [[글자 열, URL 열], …] — 글자 칸에 URL 링크를 건다(값은 그대로라 비교·재실행에 영향 없음) */
  function applyLinks(r0, vals2d) {
    if (!opts.links || !vals2d.length) return;
    var h = loadHeader();
    opts.links.forEach(function (pair) {
      var tc = h.indexOf(pair[0]), uc = h.indexOf(pair[1]);
      if (tc < 0 || uc < 0) return;
      var rich = vals2d.map(function (row) {
        var text = row[tc] === undefined || row[tc] === null ? "" : String(row[tc]);
        var url = String(row[uc] || "");
        var b = SpreadsheetApp.newRichTextValue().setText(text);
        if (text && /^https?:\/\//.test(url)) b = b.setLinkUrl(url);
        return [b.build()];
      });
      sh.getRange(r0, tc + 1, rich.length, 1).setRichTextValues(rich);
    });
  }
  function loadHeader() {
    if (header) return header;
    if (sh.getLastRow() === 0) { header = []; return header; }
    header = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
    while (header.length && header[header.length - 1] === "") header.pop();
    return header;
  }
  function fmtOf(c) { return opts.amountCols && opts.amountCols.indexOf(loadHeader()[c]) >= 0 ? "#,##0" : "@"; }
  function writeRun(r, c0, vals) { // vals: 한 줄의 연속 구간
    var range = sh.getRange(r, c0 + 1, 1, vals.length);
    range.setNumberFormats([vals.map(function (_, j) { return fmtOf(c0 + j); })]);
    range.setValues([vals.map(safe)]);
  }
  return {
    header: loadHeader,
    setHeader: function (h) {
      sh.getRange(1, 1, 1, h.length).setNumberFormat("@").setValues([h]).setFontWeight("bold");
      sh.setFrozenRows(1);
      header = h.slice();
    },
    rows: function () {
      if (rows) return rows;
      var lr = sh.getLastRow();
      rows = lr < 2 ? [] : sh.getRange(2, 1, lr - 1, Math.max(loadHeader().length, 1)).getValues();
      return rows;
    },
    update: function (i, v) {
      if (opts.scriptCols) {
        var h = loadHeader();
        var idx = opts.scriptCols.map(function (n) { return h.indexOf(n); }).filter(function (x) { return x >= 0; }).sort(function (a, b) { return a - b; });
        // 이웃한 열끼리 묶어 한 번에 쓴다
        var k = 0;
        while (k < idx.length) {
          var j = k;
          while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j++;
          writeRun(i + 2, idx[k], v.slice(idx[k], idx[j] + 1));
          k = j + 1;
        }
      } else {
        writeRun(i + 2, 0, v);
      }
      applyLinks(i + 2, [v]);
      if (rows) rows[i] = v.slice();
    },
    append: function (vs) {
      if (!vs.length) return;
      var w = 0;
      vs.forEach(function (r) { w = Math.max(w, r.length); });
      var padded = vs.map(function (r) { var x = r.slice(); while (x.length < w) x.push(""); return x; });
      var range = sh.getRange(Math.max(sh.getLastRow(), 1) + 1, 1, padded.length, w);
      range.setNumberFormats(padded.map(function (r) { return r.map(function (_, c) { return fmtOf(c); }); }));
      range.setValues(padded.map(function (r) { return r.map(safe); }));
      applyLinks(range.getRow(), padded);
      if (rows) padded.forEach(function (r) { rows.push(r); });
    },
  };
}
