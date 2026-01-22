# フレックス退勤時刻計算アプリ

フレックス社員が出勤時刻を入力すると、退勤時刻を自動計算してくれるWebアプリです。

## 特徴

- バニラTypeScript + HTML + CSS で実装
- アクセシビリティ対応（WCAG準拠）
- セマンティックなHTML
- Pure Functionによるロジック実装
- UIとロジックの完全分離

## 使い方

### 1. 依存関係のインストール

```bash
npm install
```

### 2. TypeScriptのビルド

```bash
npm run build
```

### 3. ローカルサーバーの起動

```bash
npm run serve
```

ブラウザで `http://localhost:8000` にアクセスしてください。

### 4. アプリの使用方法

1. **出勤時刻**：4桁の数字を入力（例：0930 → 9:30と表示）
2. **現在時刻ボタン**：現在時刻を自動入力
3. **勤務時間**：デフォルト7.5時間（変更可能）
4. **休憩時間**：デフォルト1時間（変更可能）
5. **退勤時刻**：自動計算されて表示されます

## プロジェクト構成

```
flexy/
├── index.html          # メインHTMLファイル
├── style.css           # スタイルシート
├── src/
│   ├── logic.ts       # ビジネスロジック（Pure Functions）
│   └── ui.ts          # UI処理
├── dist/              # コンパイル済みJavaScriptファイル
│   ├── logic.js
│   └── ui.js
├── tsconfig.json      # TypeScript設定
├── package.json       # npm設定
├── CLAUDE.md          # 開発ガイドライン
└── README.md          # このファイル
```

## コーディング規則

- 関数は全てアロー関数
- ESモジュール形式
- Pure Function（純粋関数）でロジック構成
- 変数宣言は原則 `const`、再代入禁止
- ロジックとUIの完全分離
- セマンティックHTML
- WCAG準拠のアクセシビリティ
- margin禁止、padding使用
- クリック可能要素にアイコン設置
- :hover/:focus時に形状変化を含む

## 開発

### 監視モード

```bash
npm run watch
```

TypeScriptファイルの変更を監視して自動的にビルドします。
