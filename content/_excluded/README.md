# 제외한 콘텐츠

로더가 읽지 않는 폴더다. 사이트에 나오지 않는다.

- 카뮈(`camus.philosopher.json`, `anxiety-meaning-camus.json`): 국내 저작권 보호 기간 확인 전까지 제외(사용자 결정 2026-12-02).
  되돌리려면 철학자 줄을 philosophers.json에, 카드를 cards/에 옮기고 schools.json의 existential, topics.json의 anxiety-meaning > make-meaning에 "camus"를 다시 넣는다. 되돌릴 때 철학자에 profile(계열 7개에 10점)·profileNote를 추가해야 한다(예: 실존 7 · 염세 2 · 공동체 1).
- 붓다 카드 2장(`cards/relation-love-buddha.json`, `cards/relation-alone-buddha.json`)과 개념 풀이 '갈애'(`concepts-tanha.json`): 2026-12-16 숨은 질문 되살리기에서 붓다 카드 쏠림을 줄이려고 뺐다(사용자 12/16 "붓다의 내용은 추려서 1 2개 빼면"). 두 카드 모두 같은 갈래에 다른 활성 철학자(프로이트 · 쇼펜하우어)가 있어 빼도 질문이 숨지 않는다. 근거 `docs/content/revive-questions-2026-12-16.md`.
  되돌리려면 카드를 cards/로, 개념을 concepts.json으로 옮기고 topics.json의 relation-love > love-as-drive, relation-alone > complete-alone에 "buddha"를 다시 넣는다. 테스트 echo(t2a · t6d · t20d), ask/buddha.json의 buddha-a1 cardId, docs/ai/eval-set.jsonl e22 · e24, scripts/carousel.tsx p15 · p18도 되돌린다.
