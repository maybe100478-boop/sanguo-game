# 천하통일

삼국지 시대 형주 북부에서 숨은 인재를 등용하고 도시를 하나씩 차지해 가는 턴제 전략 게임이에요.

기획은 `docs/기획서.md`, 개발 순서는 `docs/개발계획.md`, 진행 상황은 `docs/진행기록.md`에 있어요.

## 내 컴퓨터에서 실행하기

VS Code에서 `game2` 폴더를 터미널로 연 뒤 입력해요. (이 컴퓨터의 PowerShell에서는 `npm` 대신 `npm.cmd`를 써요.)

```
npm.cmd install      # 처음 한 번만. 필요한 도구를 내려받아요
npm.cmd run dev      # 게임을 켜요. 나오는 주소(http://localhost:5173)를 브라우저로 열어요
```

같은 와이파이에 연결된 휴대폰에서는 `npm.cmd run dev`가 보여 주는 `Network:` 주소로 열 수 있어요. 끌 때는 터미널에서 `Ctrl + C`를 눌러요.

- 지도 바로 열기: 주소 끝에 `?map`을 붙여요. `?map=xinye`처럼 도시 번호를 붙이면 그 도시 창까지 열려요.
- 그림 규격 화면: 처음 화면의 **그림 규격 보기** 버튼, 또는 주소 끝에 `?spec`을 붙여요.
- 도시, 세력, 길, 숫자는 `src/data/scenario.ts`에서 고쳐요.
- 그림 크기 숫자는 `src/data/artSpec.ts`에 있어요.

## 시험하기

```
npm.cmd test         # 게임 규칙 시험
npm.cmd run build    # 배포용 파일을 dist 폴더에 만들어요 (타입 검사 포함)
```

## 웹에 배포하기 (GitHub Pages)

1. GitHub에서 새 저장소를 만들어요. 무료 계정에서는 **Public**이어야 Pages를 쓸 수 있고, 코드도 공개돼요.
2. **Add file → Upload files**로 이 폴더의 내용을 올려요. `node_modules`와 `dist` 폴더는 올리지 않아요.
3. **`.github` 폴더는 끌어다 놓기로 올라가지 않아요.** 따로 만들어요:
   **Add file → Create new file**을 누르고, 파일 이름 칸에 `.github/workflows/deploy.yml`을 입력한 뒤,
   이 폴더의 `.github/workflows/deploy.yml` 내용을 그대로 복사해 붙여 넣고 **Commit changes**를 눌러요.
4. 저장소의 **Settings → Pages → Source**를 **GitHub Actions**로 바꿔요.
5. 몇 분 뒤 **Actions** 탭에서 초록색 체크가 뜨면 배포 완료예요. 주소는 Settings → Pages에 나와요.
