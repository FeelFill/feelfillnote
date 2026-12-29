# 필노트

> feel & fill 필노트<br>
> 당신의 일상을 채우고 펼치세요.

이달의 목표, 오늘 약·영양제, 주간 캘린더(할 일·식단), 데일리 루틴, 월간 루틴 체크표, 한 줄 일기·기분 그래프, 월말 회고를 한 화면에서 관리하는 PWA입니다. 앱 설치 없이 링크로 열고, 휴대폰 홈 화면에 추가하면 앱처럼 쓸 수 있습니다.

## 데이터는 어디에 저장되나요?

- 모든 기록은 **각자의 휴대폰 브라우저에만** 저장됩니다(localStorage). 서버도, 로그인도 없습니다.
- 브라우저 데이터를 지우거나 휴대폰을 바꾸면 기록도 사라집니다. 화면 맨 아래 **기록 백업**으로 파일을 저장해 두면 **기록 복원**으로 되살릴 수 있습니다.
- 같은 주소(feelfill.github.io)의 할망수첩과 브라우저 저장 공간(약 5MB)을 함께 씁니다.

## 파일 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 앱 전체(CSS·JS 포함 단일 파일) |
| `og-image.jpg` | 링크 미리보기(카카오톡 등) 이미지 1200×630 |
| `manifest.webmanifest` | 홈 화면 아이콘·이름·전체 화면 설정 |
| `sw.js` | 오프라인에서도 열리도록 앱 파일을 저장하는 서비스 워커 |
| `icons/` | 홈 화면·파비콘 아이콘('필', GS 혜자라운드 Bold) |

## 수정해서 다시 배포할 때

- 파일을 고쳐 `main`에 올리면 GitHub Pages가 자동으로 다시 배포합니다.
- **아이콘 등 파일을 바꾸면 `sw.js`의 `VERSION` 값을 올려 주세요**(예: `pilnote-v1` → `pilnote-v2`).

## 사용한 글꼴

- 본문: [Pretendard](https://github.com/orioncactus/pretendard) — SIL Open Font License 1.1, jsDelivr CDN.
- 숫자·시간: [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) — SIL Open Font License 1.1, Google Fonts.
- 아이콘 글자 '필': GS 혜자라운드 Bold(© GS Retail). 아이콘 이미지로만 쓰고 폰트 파일은 저장소에 포함하지 않습니다.
