# 스티커 사진·AI 사진 놀이 배치 (2026-12-27)

## 결론
무료 스티커 사진을 홈 첫 화면 바로 아래에 크게 두고, 거기서 이어지는 유료 기능을 크레딧 수와 함께 붙인다.
돈을 내라는 안내는 결과를 본 뒤(완성 화면)에 둔다.

## 벤치마크
| 회사 | 확인한 사실 | 우리가 가져온 것 |
|---|---|---|
| Photoroom | 처음 쓰는 화면에서 사진을 넣고 배경을 지우게 한 뒤, 그 직후에 유료 안내를 보여 준다. 연 매출 규모(ARR) 약 $65M(2024년 3월경, 추정) → 약 $94M(2024년, 추정) | 무료로 결과를 먼저 보고, 완성 화면에서 유료 기능 제안 |
| Meitu | 2026 상반기 매출 22.1억 위안(+22.1%), 유료 구독자 1,844만 명, 구독률 6.5% | 많은 사람이 무료로 쓰고 일부가 결제하는 구조. 무료 입구를 넓게 |
| YouCam(Perfect Corp) | 구독과 별도로 AI 기능용 포인트를 판매. 2026년 2분기 매출 $16.3M(전년과 비슷), 구독자 82만 명(1년 전 96만 명) | 구독 없이 크레딧만 파는 지금 방식 유지. 구독자 감소는 경고로 볼 것 |
| SNOW | 기본 무료 + VIP(한국 월 8,900원). 매출은 3년 연속 늘었지만 2025년 영업손실 192억 원. 기본 기능까지 유료로 막는다는 불만이 있다는 제3자 요약 | 기본 촬영·저장은 막지 않는다 |
| 무인 사진관 | 1회 약 6,000~7,000원, 이용자 80% 이상이 10~20대 | "집에서 무료"가 분명한 장점 |

한계: 검색 결과 요약으로 확인했고 각 앱을 직접 설치해 화면을 보지는 않았다. 홈 화면 배치 자체와 매출의 관계를 보여 주는 공개 자료는 찾지 못했다.
무료 → 유료 전환율 참고치: 무료 체험형 2.2%, 먼저 결제형 12.1%(RevenueCat 2025, 구독 앱 다운로드 35일 중앙값). 크레딧 방식인 우리와 바로 비교하지 말 것.

## 배치
1. **홈**: 히어로(AI 메이크업) → **스티커 사진(무료, 큰 카드) + AI로 더 해보기 4개(크레딧 표시)** → 무료 테스트 → AI 스튜디오 → …
   - AI 메이크업은 주력 상품이라 첫 자리를 그대로 둔다.
2. **하단 '무료' 탭·상단 메뉴**: 스티커 사진을 AI 스튜디오에서 무료 묶음 맨 앞으로 이동. 묶음 이름 "무료 테스트" → "무료로 해보기".
3. **AI 스튜디오**: 캐리커처는 '더 해보기' 첫 자리.
4. **스티커 사진 완성 화면**: 저장·공유 아래 "더 해볼까요?" — 이모티콘 1, 칸마다 메이크업 2, 모이기 2 크레딧.

## 측정 (배포 4주 뒤)
- `select_promotion` creative_slot=`home_booth` 의 promotion_id 별 클릭 (booth / emotion / caricature / cells / crew)
- `booth_start` → `booth_done` → `booth_save` → `booth_next`
- 볼 것: 완성한 사람 중 유료 기능을 누른 비율, 히어로 셀카 올리기(`home_hero_upload`)가 줄지 않았는지
- 히어로 업로드가 뚜렷이 줄면 이 칸을 무료 테스트 아래로 내린다.

## 출처
- Photoroom: https://www.revenuecat.com/blog/growth/app-value-paywall · https://sacra.com/c/photoroom · https://sacra.com/research/photoroom-background-removal-app
- Meitu: https://secure.businesswire.com/news/home/20260827842032/en/Meitu-2026-Interim-Results-AI-Applications-for-Productivity-Continue-to-Break-New-Ground-as-Net-Profit-Grows-39.5-YoY
- Perfect Corp: https://fashionunited.com/news/business/perfect-corp-reports-net-income-growth-in-second-quarter-2026/2026072873737
- SNOW: https://news.mtn.co.kr/news-detail/2026082715122339996 · https://marlvel.ai/api/llm/apps/photo-video/snow-ai-profile
- 무인 사진관: https://www.wikitree.co.kr/articles/1151054 · https://www.hankyung.com/article/2025050921817
- 전환율: https://www.airbridge.io/en/blog/paywall-conversion-structural-decisions
