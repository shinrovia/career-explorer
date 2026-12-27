# SHINROVIA — 共通テーマ・個別ページ版（Phase 01–02）

高校生向け進路探究サイト。従来の1,000職種・22カテゴリ・学問25系統・学部19系統、興味診断、検索、比較、お気に入り、関連職業、ポップアップを維持しています。

## GitHub Pagesへの反映

1. 公開リポジトリ career-explorer のローカルクローンを用意します（GitHub Desktopで Clone repository）。
2. 念のため現在のブランチをバックアップします。
3. このZIPを展開し、**中身をリポジトリのルートへコピーして上書き**します。`.git` は触らないでください。ZIP自体や外側のフォルダはアップロードしないでください。
4. GitHub Desktopで変更を確認して Commit、Push します。1,000件以上のHTMLをブラウザのアップロード機能で個別登録する必要はありません。
5. GitHub Pagesの公開完了後、トップ、職業個別ページ、学問個別ページ、学部個別ページ、テーマ切替、お気に入り共有を確認します。

画像保管用の別アカウント・リポジトリには変更不要です。既存の外部職業画像URLはそのままです。学問・学部44枚の画像もZIP内に含まれます。

## 公開URL

- トップ: https://shinrovia.github.io/career-explorer/
- 職業: /career-explorer/careers/001/ （職業IDをそのまま使用）
- 学問: /career-explorer/academic/01/ （既存画像番号と一致）
- 学部: /career-explorer/faculty/01/ （既存画像番号と一致）
- 各索引: /career-explorer/careers/、academic/、faculty/
- sitemap: https://shinrovia.github.io/career-explorer/sitemap.xml

公開後、既存のGoogle Search Consoleのプロパティに sitemap.xml を送信してください。検索結果への掲載は保証されません。プロジェクトサイト配下の robots.txt はドメイン直下の robots.txt の代わりにならないため、新規追加していません。

## 変更点

- `index.html`：共通テーマ選択・索引へのリンク・読み込み指定。
- `css/style.css`：既存CSSの色を共通トークン参照に変更。ライト時の元の色値・レイアウトは同等。
- `css/theme.css`、`js/theme.js`：ライト／ダーク／端末設定、および端末内の設定保存。
- `js/app.js`：ポップアップから個別ページへのリンク、学問・学部絞り込みへのURL導線、別タブ・ページからの戻り時のお気に入り同期。
- `css/individual.css`、`js/individual.js`：個別ページ共通デザイン・お気に入り・リンクコピー。
- `careers/`：職業1,000件＋索引、`academic/`：25件＋索引、`faculty/`：19件＋索引。
- `sitemap.xml`：トップを含む1,048 URL。
- `.nojekyll`：GitHub Pagesで静的ファイルをそのまま配信。
- `scripts/build-pages.mjs`：単一の既存マスターから個別ページと索引、サイトマップを再生成するツール。

既存のデータと画像は無変更。その他の検索・興味診断・比較モジュールも維持。

## 更新方法

データや解説を更新したときは Node.js で次を実行してください。

```bash
node scripts/build-pages.mjs
node scripts/verify-app.mjs
python scripts/verify-pages.py
```

最後の検査にはPythonのlxmlが必要。生成処理はNode.js標準ライブラリのみ。職業IDや既存画像名は変更しないでください。職種・学問系統を追加削除する場合は、生成処理の期待件数も更新してください。古い個別ページの削除は手動で確認してください。

## 検証

- 全1,044個別HTMLのタイトル・説明・canonical・内部リンク（33,045件）を検証。
- 元ZIPのデータ・画像55ファイルがバイト単位で一致。
- 1,000職業のカードと4,000タブ描画、22カテゴリ色、お気に入り追加解除、テーマ保存をコードで検証。
- ライトモードの既存CSSを色トークン展開後に比較し同等であることを確認。
- 実際のPC・iPad・スマートフォンでの描画テストは未実施（実行環境のChromium本体が利用不可）。公開前後に確認してください。
- PWA、検索候補、教科別入口、社会課題別入口、ランダム探索、特集は今回未実装。次の段階で追加。

## Phase 08: PWA
HTTPS上でホーム画面追加に対応。iOS/iPadOSはSafariの共有メニューから「ホーム画面に追加」。Android/Chromeはメニューのインストール機能を利用。基本画面・スクリプトを事前保存し、訪問済みページ・画像は上限付きで保存。未訪問ページはオフラインでは利用できない場合があります。更新時は sw.js のキャッシュバージョンを変更してください。実機確認は別途必要です。

## Phase 09
After regenerating HTML, run `python scripts/optimize-pages.py` then `python scripts/verify-pages.py` and `node scripts/verify-app.mjs`.
Submit the project sitemap in Google Search Console. The project-level robots.txt is supplementary; crawlers use the origin-root robots.txt. Browser performance and PWA installation require testing on the deployed site.

## Phase 10 UI
トップと探索ページのHTML、css/subjects.cssを更新。個別ページ再生成時は探索ページの exploration-main と exploration-banner の装飾を再適用してください。
