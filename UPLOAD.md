# GitHub Pages에 올리기

이 폴더는 빌드 없이 그대로 배포하는 정적 사이트입니다. 계정 정보, 서버 플러그인, 플레이어 데이터는 포함하지 않습니다.

## 가장 간단한 방법: GitHub Desktop

파일이 많으므로 웹사이트에 수천 개 파일을 드래그하는 대신 GitHub Desktop을 권장합니다.

1. https://desktop.github.com/ 에서 GitHub Desktop을 설치하고 로그인합니다.
2. **File → New repository**를 누르고 이름을 `ubom-gallery`로 지정합니다. Local path는 바탕화면으로 둡니다.
3. 만들어진 `바탕화면/ubom-gallery` 폴더를 엽니다.
4. 제공한 미리보기 폴더 **안의 파일과 폴더 전부**를 `ubom-gallery` 안에 복사합니다. `index.html`이 `ubom-gallery/index.html`에 있어야 합니다. `.git` 폴더는 그대로 둡니다.
5. GitHub Desktop에서 변경 목록을 확인하고 Summary에 `컬렉션 미리보기`를 적은 뒤 **Commit to main**을 누릅니다.
6. **Publish repository**를 누릅니다. 공개 배포라면 **Keep this code private**를 해제하고 Publish합니다. 서버 JAR이나 다른 서버 폴더를 추가로 넣지 마세요.
7. GitHub 웹사이트에서 저장소를 열고 **Settings → Pages**로 갑니다.
8. Build and deployment에서 **Source: Deploy from a branch**, **Branch: main**, 폴더 **/(root)**를 선택하고 Save를 누릅니다.
9. 배포가 완료되면 Pages 화면에 표시되는 주소를 엽니다.

주소 예: `https://내아이디.github.io/ubom-gallery/`

폴더 이름이나 저장소 이름은 바꿔도 됩니다. 모든 모델·음원 경로가 상대 경로이므로 프로젝트 주소 아래에서도 작동합니다.

## 주의할 업로드 위치

- ZIP 파일 자체를 저장소에 올리는 방식이 아닙니다. **압축을 풀고 내용물**을 넣습니다.
- `index.html`, `app.js`, `viewer.js`, `style.css`, `catalog.json`, `data`, `audio`, `assets`, `vendor`, `thumbs`, `.nojekyll`이 같은 최상위 폴더 아래 있어야 합니다.
- `catalog.json`만 올리거나 `data` 폴더를 빼면 3D 모델이 열리지 않습니다.
- GitHub Pages 설정 화면에 표시된 실제 URL을 사용합니다. 저장소의 `github.com/...` 주소는 미리보기 사이트 주소가 아닙니다.
- 무료 개인 계정이라면 공개 저장소로 배포하는 방법이 간단합니다. 비공개 저장소의 Pages 지원 여부는 계정 요금제에 따라 다릅니다.

## 내 컴퓨터에서 먼저 보기

`PREVIEW.cmd`를 실행한 뒤 표시되는 주소를 엽니다. 이 컴퓨터에 Python이 필요합니다.

직접 실행하려면 이 폴더에서 터미널을 열고 다음 명령을 실행합니다.

```text
python -m http.server 8790 --bind 127.0.0.1
```

브라우저 주소: `http://127.0.0.1:8790/`

종료: 터미널에서 Ctrl+C. `index.html`을 더블클릭하는 file:// 방식은 모델 파일 로딩이 차단될 수 있습니다.

## 업데이트

새로 제공받은 사이트 파일을 같은 저장소 폴더에 반영하고 GitHub Desktop에서 **Commit → Push origin**하면 Pages가 다시 배포됩니다.

현재 파일은 서버에 적용된 특정 시점의 스냅샷입니다. 서버를 바꿨다고 이 사이트가 자동으로 갱신되지는 않습니다.

## 표시 범위

- 비활성 코디는 제외했습니다. 가구는 기본 종류로 묶고 색상은 상세 미리보기에서 바꿉니다.
- 애니메이션은 실제 배포 팩에 들어 있는 모델 프레임을 재생합니다.
- 브라우저 3D 조명과 렌더러가 게임과 다르므로 게임 화면과 미세하게 다를 수 있습니다. 게임 플러그인이 별도로 생성하는 파티클은 재현하지 않습니다.
- BGM은 실제 서버 팩의 1초 조각을 각각 디코딩한 뒤 무손실 FLAC으로 연결했습니다. 추가 손실 압축을 하지 않았습니다. 게임 안의 실시간 지역 전환·볼륨 설정·네트워크 타이밍은 청음본에 포함되지 않습니다.
- 음원은 클릭할 때만 재생되고, 한 번에 하나만 재생됩니다.
- 최신 Chrome·Edge·Firefox·Safari 사용을 권장합니다. 3D는 WebGL, 압축 모델은 DecompressionStream을 사용합니다.

공식 안내:
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site

