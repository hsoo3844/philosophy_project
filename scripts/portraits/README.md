# 철학자 초상 만들기

1. `python3 collect.py <원본폴더>`: 영어 위키백과 대표 초상 → 위키미디어 공용 라이선스 확인(퍼블릭 도메인·CC0·CC BY·CC BY-SA만) → 내려받기 + manifest.json(출처).
   대표 이미지가 없거나 얼굴이 안 보이면 공용 검색으로 다른 옛 그림을 찾아 같은 폴더에 `<철학자 id>.jpg`로 넣고 출처를 manifest에 더한다.
2. `python3 sketch.py <원본폴더> <출력폴더> crops.json`: 연필 소묘 변환(얼굴 중심 자르기, 배경 정리, 256px JPEG). 전신 그림처럼 얼굴이 작으면 crops.json에 자를 영역(비율)을 적는다.
3. 결과를 `public/portraits/<id>.jpg`에, 출처를 `content/portraits.json`에 넣고 `npm run og`.

저작권: 저작권이 남은 사진·현대 그림(예: 20세기 인물 사진, 현대 화가의 표준영정)을 보고 따라 그리지 않는다(2차적 저작물). 그런 사람은 실루엣.
