# GraphRAG 학습코칭 AI MVP

`deep-research-report.md`의 설계 내용을 바탕으로 만든 브라우저 실행형 프로토타입입니다.

## 실행 방법

`index.html`을 브라우저로 열면 됩니다. 별도 설치나 서버 실행은 필요하지 않습니다.

## 포함 기능

- 학습자 프로필과 동의 상태 관리
- GraphRAG 검색 라우팅 시뮬레이션: Basic, Local, Global, DRIFT, Question Generation
- 공유 도메인 그래프와 개인 학습자 상태 그래프의 간단한 시각화
- 우선순위 점수 기반 주간 학습 계획 생성
- 문항 생성, 답안 채점, mastery와 복습위험 업데이트
- trace, 감사 로그, KPI, 평가 매트릭스 운영 화면

## 파일 구성

- `index.html`: 앱 화면 구조
- `styles.css`: 반응형 UI 스타일
- `app.js`: 샘플 데이터, 검색 라우팅, 계획 생성, 채점 로직
- `deep-research-report.md`: 원본 설계 보고서
