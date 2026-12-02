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
