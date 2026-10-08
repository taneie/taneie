# 06. 運用・開発手順

## 1. ローカル起動

### 1.1 依存関係のインストール

```bash
npm install
```

### 1.2 フロントエンド起動

```bash
npm run dev
```

ブラウザで以下を開く。

```text
http://127.0.0.1:5173/
```

## 2. DB/API起動

### 2.1 PostgreSQL起動

```bash
docker compose up -d postgres
```

### 2.2 Prismaマイグレーション

```bash
npm run db:migrate
```

### 2.3 初期データ投入

```bash
npm run db:seed
```

### 2.4 API起動

```bash
npm run api:dev
```

ヘルスチェック:

```text
http://127.0.0.1:8787/api/health
```

## 3. Docker Desktopを使わない環境構築方針

本プロジェクトでは、ローカルDBとして `docker-compose.yml` の PostgreSQL コンテナのみを使用する。Docker Desktop固有の機能には依存しないため、以下の方針で構築する。

| OS      | 推奨方針                                                                  | 備考                                                                   |
| ------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Windows | WSL2 Ubuntu 内に Docker Engine / Docker Compose Plugin / Node.js を入れる | Node.js、npm、Docker、プロジェクトファイルをすべてWSL2側に寄せる       |
| macOS   | Colima + Docker CLI + Docker Compose Plugin を使う                        | Docker Desktopを使わず、Colima上のDocker runtimeでPostgreSQLを起動する |

混在構成、たとえば「Node.jsはWindows側、DockerはWSL2側」は `localhost`、ファイル監視、権限で詰まりやすいため避ける。

## 4. Windows環境構築手順（Docker Desktop不使用）

### 4.1 前提

- Windows 11 推奨
- WSL2 有効化済み
- Ubuntu 24.04 LTS または 22.04 LTS
- 作業はすべてWSL2 Ubuntuターミナル内で実行する
- プロジェクトは `/home/<user>/projects/` 配下など、WSL2側ファイルシステムに配置する

非推奨の配置例:

```text
/mnt/c/Users/<user>/...
```

推奨の配置例:

```text
/home/<user>/projects/frichy
```

### 4.2 WSL2 UbuntuにDocker Engineをインストール

Ubuntuターミナルで実行する。

```bash
sudo apt update
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

sudo tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

### 4.3 Dockerサービス起動確認

WSL2でsystemdが有効な場合:

```bash
sudo systemctl status docker
sudo systemctl start docker
```

systemdが使えない場合は、WSL2の設定でsystemdを有効化するか、利用環境のルールに従ってDocker daemonを起動する。

### 4.4 sudoなしでDockerを実行できるようにする

```bash
sudo usermod -aG docker $USER
```

一度Ubuntuを終了して入り直す。

```powershell
wsl --shutdown
```

再度Ubuntuを開き、確認する。

```bash
docker run hello-world
docker compose version
```

### 4.5 Node.jsをWSL2 Ubuntuにインストール

Node.jsはVercel / Dockerfile と合わせて 24.x を使用する。

`nvm` を使う例:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.bashrc
nvm install 24
nvm use 24
node -v
npm -v
```

### 4.6 プロジェクト配置と依存関係インストール

```bash
mkdir -p ~/projects
cd ~/projects
# ZIP展開済みディレクトリ、またはgit cloneしたディレクトリへ移動
cd frichy

npm install
cp .env.example .env
```

### 4.7 PostgreSQL起動

```bash
docker compose up -d postgres
docker compose ps
```

### 4.8 DB初期化

```bash
npm run db:migrate
npm run db:seed
```

### 4.9 API起動

```bash
npm run api:dev
```

ヘルスチェック:

```text
http://127.0.0.1:8787/api/health
```

### 4.10 フロントエンド起動

別ターミナルでWSL2 Ubuntuを開き、同じプロジェクトディレクトリで実行する。

```bash
npm run dev
```

Windows側ブラウザで以下を開く。

```text
http://127.0.0.1:5173/
```

### 4.11 Windows環境での注意点

- Windows側のNode.jsとWSL2側のDockerを混在させない。
- プロジェクトは `/mnt/c/...` ではなくWSL2側に置く。
- `DATABASE_URL` は通常、既定値の `localhost:5432` のままでよい。
- ポート `5432`、`5173`、`8787` が既に使われている場合は停止するか、設定を変更する。
- VS Codeを使う場合は、Remote - WSL でWSL2内のプロジェクトを開く。

## 5. macOS環境構築手順（Docker Desktop不使用）

### 5.1 前提

- Homebrew導入済み
- Node.js 24.xを使用
- Docker Desktopは使わない
- PostgreSQLはColima上のDocker runtimeで起動する

### 5.2 Colima / Docker CLI / Docker Composeをインストール

```bash
brew install colima docker docker-compose
```

`docker compose` が使えない場合は、Homebrewの環境によってCompose pluginのリンク状態が異なる可能性がある。以下で確認する。

```bash
docker --version
docker compose version
```

`docker compose version` が失敗する場合は、`docker-compose` コマンドの利用可否も確認する。

```bash
docker-compose version
```

本ドキュメントでは `docker compose` を前提に記載する。必要に応じて `docker compose` を `docker-compose` に読み替える。

### 5.3 Colimaを起動

```bash
colima start --runtime docker
```

確認:

```bash
docker run hello-world
docker ps
```

### 5.4 Node.jsをインストール

Node.jsはVercel / Dockerfile と合わせて 24.x を使用する。

`nvm` を使う例:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.zshrc
nvm install 24
nvm use 24
node -v
npm -v
```

Homebrewで入れる場合:

```bash
brew install node
node -v
npm -v
```

### 5.5 プロジェクト配置と依存関係インストール

```bash
cd ~/projects/frichy
npm install
cp .env.example .env
```

### 5.6 PostgreSQL起動

```bash
docker compose up -d postgres
docker compose ps
```

### 5.7 DB初期化

```bash
npm run db:migrate
npm run db:seed
```

### 5.8 API起動

```bash
npm run api:dev
```

ヘルスチェック:

```text
http://127.0.0.1:8787/api/health
```

### 5.9 フロントエンド起動

別ターミナルで実行する。

```bash
npm run dev
```

ブラウザで以下を開く。

```text
http://127.0.0.1:5173/
```

### 5.10 macOS環境での注意点

- Colimaが停止しているとPostgreSQLコンテナも使えないため、開発前に `colima status` を確認する。
- `localhost` で疎通しない場合は `127.0.0.1` を使う。
- このプロジェクトではNuxt/Viteのsocketエラー対策として `Frontend/scripts/nuxt-short-tmp.mjs` を経由するため、直接 `npx nuxt dev` ではなく `npm run dev` を使う。
- Colimaのディスク容量が不足した場合は、Colima VMのディスク設定を拡張する。

## 6. OS共通の起動順序

Docker Desktopを使わない場合も、プロジェクト自体の起動順序は同じである。

```bash
npm install
cp .env.example .env

docker compose up -d postgres
npm run db:migrate
npm run db:seed

npm run api:dev
npm run dev
```

## 7. OS共通の停止・再起動

PostgreSQLコンテナ停止:

```bash
docker compose stop postgres
```

PostgreSQLコンテナ再起動:

```bash
docker compose restart postgres
```

コンテナとネットワークを停止・削除:

```bash
docker compose down
```

DBボリュームも削除して初期化する場合:

```bash
docker compose down -v
```

`down -v` はDBデータを削除するため、必要なデータがある場合は事前にバックアップする。

## 8. 環境変数

| 変数                     |        必須 | デフォルト/例                                                                    | 説明                                  |
| ------------------------ | ----------: | -------------------------------------------------------------------------------- | ------------------------------------- |
| `DATABASE_URL`           |           ○ | `postgresql://frichy:frichy@localhost:5432/frichy?schema=public` | PostgreSQL接続文字列                  |
| `API_PORT`               |           - | `8787`                                                                           | APIポート                             |
| `JWT_SECRET`             |           ○ | `replace-with-a-long-random-secret`                                              | JWT署名鍵。本番では長いランダム値必須 |
| `JWT_EXPIRES_IN`         |           - | `7d`                                                                             | JWT有効期限                           |
| `CORS_ORIGIN`            |           - | `http://127.0.0.1:5173,http://localhost:5173`                                    | CORS許可オリジン                      |
| `APP_PUBLIC_URL`         |           - | `https://<production-domain-or-cloud-run-url>`                                   | メール本文に記載するFrichy公開URL     |
| `PRIVACY_POLICY_VERSION` |           - | `2026-06-10`                                                                     | 同意記録に保存するポリシー版          |
| `WEB_PUSH_PUBLIC_KEY`    | 通知利用時○ | 空                                                                               | VAPID公開鍵                           |
| `WEB_PUSH_PRIVATE_KEY`   | 通知利用時○ | 空                                                                               | VAPID秘密鍵                           |
| `WEB_PUSH_SUBJECT`       | 通知利用時○ | `mailto:admin@example.com`                                                       | VAPID subject                         |
| `SMTP_HOST`              | メール利用時○ | `<initial-domain>.sakura.ne.jp`                                                 | さくらSMTPサーバー                    |
| `SMTP_PORT`              | メール利用時○ | `587`                                                                           | SMTPポート。465を使う場合は `SMTP_SECURE=true` |
| `SMTP_SECURE`            |           - | `false`                                                                         | 465は `true`、587は `false`           |
| `SMTP_USER`              | メール利用時○ | `noreply@example.com`                                                           | SMTP認証ユーザー。さくらのメールアドレス |
| `SMTP_PASSWORD`          | メール利用時○ | 空                                                                               | SMTP認証パスワード。Secret Managerで管理 |
| `EMAIL_FROM`             | メール利用時○ | `Frichy <noreply@example.com>`                                                  | 生存確認メールの送信元                |
| `EMAIL_REPLY_TO`         |           - | `sales@example.com`                                                              | 生存確認メールの返信先                |
| `DATA_ENCRYPTION_KEY`    |       本番○ | 空                                                                               | 個人情報暗号化鍵                      |
| `GCS_BUCKET_NAME`          |       本番○ | 空                                                                               | 本番レジュメ保存用のGoogle Cloud Storage bucket名 |
| `BLOB_READ_WRITE_TOKEN`   |  Blob利用時○ | 空                                                                               | Vercel Blob private store の読み書きトークン。開発環境でBlobを使う場合のみ |
| `BLOB_UPLOAD_CALLBACK_URL` | Vercel外API時○ | 空                                                                            | `/api/resumes/blob-upload` の公開URL。Vercel Blobのclient uploadを使う場合のみ |
| `RESUME_UPLOAD_MAX_BYTES` |           - | `10485760`                                                                       | API側のレジュメアップロード上限       |
| `NUXT_PUBLIC_RESUME_UPLOAD_MAX_BYTES` | - | `10485760`                                                               | フロント表示・事前検証用の上限        |
| `NUXT_PUBLIC_SHOW_DEMO_LOGIN` | Devのみ | `false`                                                                    | ログイン画面のデモアカウント入口表示  |

## 9. 暗号化鍵生成

```bash
openssl rand -base64 32
```

生成した値を `DATA_ENCRYPTION_KEY` に設定する。値を変更すると既存暗号化データを復号できなくなるため、環境ごとに固定して安全に保管する。

## 10. Web Push鍵生成

```bash
npx web-push generate-vapid-keys
```

生成値を以下に設定する。

- `WEB_PUSH_PUBLIC_KEY`
- `WEB_PUSH_PRIVATE_KEY`
- `WEB_PUSH_SUBJECT`

## 11. 確認コマンド

```bash
npm run typecheck
npm run build
npm run api:build
npm run db:generate
```

## 12. ビルド・デプロイ関連

この章は、GCP/Neon/Vercelの初回作成が完了している運用中の環境を対象にする。
GCP project作成、API有効化、Artifact Registry作成、Service Account作成、Workload Identity設定などの初回構築手順はここでは扱わない。

### 12.1 環境とデプロイ方針

| 環境 | 用途 | デプロイ先 | デプロイ方法 | 備考 |
| ---- | ---- | ---------- | ------------ | ---- |
| 開発 | UI確認、営業デモ、軽微な動作確認 | Vercel | Git push後のVercel自動デプロイ | レジュメアップロードは未設定でも許容 |
| 本番 | 実運用 | Cloud Run | GitHub Actions `Deploy Cloud Run` を手動実行 | APIと静的フロントを同一コンテナで配信 |

本番デプロイの標準経路は `.github/workflows/deploy-cloud-run.yml`。
`cloudbuild.yaml` は補助的な手動Cloud Build用で、通常運用ではGitHub Actionsを使う。

### 12.2 リリース前確認

ローカルDBを起動してから、少なくとも以下を通す。

```bash
docker compose up -d postgres
npm test
npm run typecheck
npm run api:build
```

DB schemaやmigrationを変更した場合は、`backend/prisma/migrations/` にmigrationが作成されていることも確認する。

```bash
git status --short
```

### 12.3 開発環境へ反映する手順

1. 変更をcommitする。

```bash
git status --short
git add <changed-files>
git commit -m "<変更内容>"
```

2. Vercelが接続しているbranchへpushする。

```bash
git push origin main
```

3. Vercelのdeploymentが成功したことを確認する。

Vercel Project SettingsのRoot Directoryがrepository rootの場合は `vercel.json`、`Frontend` の場合は `Frontend/vercel.json` が使われる。
どちらも `npm run generate` で `Frontend/.output/public` を配信する設定にそろえている。
旧Root Directoryの `src/frontend/elev8-sp` を参照している場合も、互換用 `src/frontend/elev8-sp/vercel.json` から同じbuildへ委譲する。
旧配信パス `src/Elev8/Backend/wwwroot/sp` を参照している場合も、互換用 `src/Elev8/Backend/wwwroot/sp/vercel.json` から同じbuildへ委譲する。

4. 開発環境URLで以下を確認する。

| 観点 | 確認内容 |
| ---- | -------- |
| LP | 画面が表示され、主要文言が崩れていない |
| ログイン | デモまたは検証ユーザーでログインできる |
| 主要導線 | プロフィール、案件情報、チャット、営業管理画面へ遷移できる |

開発環境では `NUXT_PUBLIC_SHOW_DEMO_LOGIN=true` を設定するとデモログイン入口を表示できる。
レジュメ保存用secretが未設定の場合、アップロード不可でも開発環境としては許容する。

### 12.4 本番環境へ反映する手順

本番はGitHub ActionsからCloud Runへ手動デプロイする。

1. リリース対象commitが `main` にpush済みであることを確認する。

```bash
git status --short
git log -1 --oneline
```

2. DB migrationがある場合だけ、本番DBへmigrationを適用する。

```bash
DATABASE_URL='<PROD_DATABASE_URL>' npm run db:deploy
```

破壊的なDB変更を含む場合は、先にバックアップ、影響範囲、rollback方針を確認してから実行する。
DB migrationがない変更ではこの手順は不要。

3. GitHub repositoryの `Actions` を開く。

4. `Deploy Cloud Run` を選択し、`Run workflow` を押す。

5. workflowが成功したことを確認する。

このworkflowは以下を行う。

| 手順 | 内容 |
| ---- | ---- |
| 認証 | Workload Identityまたは `GCP_CREDENTIALS_JSON` でGoogle Cloudへ認証 |
| Build | Docker imageをbuild |
| Push | Artifact Registryへimageをpush |
| Deploy | Cloud Run service `frichy` へ新revisionをdeploy |

Cloud Run serviceの公開設定は既存のIAMを維持する。
`Deploy Cloud Run` workflowはrevision更新だけを行い、`--allow-unauthenticated` によるIAM変更は行わない。

認証方式はworkflow手動実行時の `auth_method` で選ぶ。既定は `auto`。
`auto` は `GCP_CREDENTIALS_JSON` が設定されていればJSON認証を優先し、未設定の場合だけWorkload Identity設定を使う。
未作成または削除済みのWorkload Identity Providerへ誤って向かわないよう、Provider名はGitHub Variablesで明示する。

| 値 | 設定例 |
| -- | ------ |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | `projects/322534405950/locations/global/workloadIdentityPools/github/providers/github` |
| `GCP_DEPLOY_SERVICE_ACCOUNT` | `frichy-github-deployer@frichy.iam.gserviceaccount.com` |

別projectへ向ける場合はGitHub Actions Variablesで上書きする。
Workload Identityを使わない場合は `GCP_CREDENTIALS_JSON` をGitHub Actions Secretsに設定する。
`auth_method=credentials_json` を選ぶとJSON認証だけを使う。

| 設定場所 | 必要な値 |
| -------- | -------- |
| GitHub Actions Variables | Workload Identityを使う場合だけ `GCP_WORKLOAD_IDENTITY_PROVIDER`、`GCP_DEPLOY_SERVICE_ACCOUNT` |
| GitHub Actions Secrets | JSON認証を使う場合だけ `GCP_CREDENTIALS_JSON` |

`google-github-actions/auth` が `invalid_target` で落ちる場合は、`GCP_WORKLOAD_IDENTITY_PROVIDER` が実在するPool/Providerを指しているか確認する。
急ぎで復旧する場合は `GCP_CREDENTIALS_JSON` を設定し、`auth_method=credentials_json` で実行する。

6. 本番URLで疎通確認する。

```bash
curl -i https://frichy-322534405950.asia-northeast1.run.app/api/health
```

7. 本番画面で最低限以下を確認する。

| 観点 | 確認内容 |
| ---- | -------- |
| 表示 | LPとログイン画面が表示される |
| 認証 | 営業ユーザーまたは検証用ユーザーでログインできる |
| 主要API | プロフィール、案件情報、チャットの取得でエラーが出ない |
| レジュメ | 本番ではGCS保存が有効で、アップロード/閲覧導線が想定通り動く |
| 生存確認メール | `SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD` / `EMAIL_FROM` 設定済み環境では営業画面から送信できる |
| 外部案件取り込み | `EXTERNAL_PROJECTS_API_KEY` 設定済み環境では手動取り込みAPIが実行できる |

### 12.5 Artifact Registryへimageだけpushする手順

Cloud Runへ反映せず、imageだけをArtifact Registryへ置く場合はGitHub Actionsの `Push Artifact Registry Image` を使う。

1. GitHub repositoryの `Actions` を開く。
2. `Push Artifact Registry Image` を選択する。
3. `Run workflow` を押す。
4. `image_tag` に任意のtagを指定する。未指定時はcommit SHAを使う。
5. `push_latest` は必要な場合だけ `true` にする。

このworkflowはCloud Runへdeployしない。

### 12.6 Secretや環境変数を変更した場合

| 変更対象 | 反映方法 |
| -------- | -------- |
| `DATABASE_URL` / `JWT_SECRET` / `DATA_ENCRYPTION_KEY` / `CORS_ORIGIN` / `SMTP_PASSWORD` / `EXTERNAL_PROJECTS_API_KEY` / `EXTERNAL_PROJECTS_IMPORT_SECRET` / `JOB_CLEANUP_SECRET` / `UNREAD_CHAT_EMAIL_SECRET` / `LOG_EXPORT_SECRET` | GCP Secret Managerの新versionを追加し、`Deploy Cloud Run` を再実行する |
| `NUXT_PUBLIC_API_BASE` / `NUXT_PUBLIC_SHOW_DEMO_LOGIN` / `GCS_BUCKET_NAME` / `LOG_EXPORT_BUCKET_NAME` / `APP_PUBLIC_URL` / `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `EMAIL_FROM` / `EMAIL_REPLY_TO` / `EXTERNAL_PROJECTS_API_URL` | GitHub Actions Variablesを更新し、`Deploy Cloud Run` を再実行する |
| Vercel開発環境の値 | Vercel Project SettingsのEnvironment Variablesを更新し、Vercelで再デプロイする |

秘密値はGitHub repositoryへcommitしない。
`SMTP_PASSWORD` をCloud Runへ渡す場合は、GitHub Actions Variable `SECRET_SMTP_PASSWORD` にGCP Secret Manager上のsecret名を設定する。
外部案件APIキーは既定で Secret Manager の `frichy-prod-external-projects-api-key`、取り込み用共有secretは `frichy-prod-external-projects-import-secret` をCloud Runへ渡す。
期限切れ案件削除用secretは既定で Secret Manager の `frichy-prod-job-cleanup-secret` をCloud Runへ渡す。
未読チャット日次メール用secretは既定で Secret Manager の `frichy-prod-unread-chat-email-secret` をCloud Runへ渡す。
APIエラーログ週次出力用secretは既定で Secret Manager の `frichy-prod-log-export-secret` をCloud Runへ渡す。
`Deploy Cloud Run` workflowはCloud SchedulerのHTTPヘッダー更新時に `frichy-prod-job-cleanup-secret`、`frichy-prod-unread-chat-email-secret`、`frichy-prod-log-export-secret` を読むため、deploy service account `frichy-github-deployer@frichy.iam.gserviceaccount.com` に各secretの `roles/secretmanager.secretAccessor` を付与しておく。
同workflowは `frichy-job-cleanup-expired`、`frichy-unread-chat-email-digest`、`frichy-api-error-log-export-weekly` を作成/更新するため、deploy service accountにproject `frichy` の `roles/cloudscheduler.admin` も付与しておく。

### 12.7 外部案件API取り込み

外部案件APIから案件メール由来の案件情報を取得し、Frichyの案件形式へ変換して登録/更新する。
同一案件は外部APIの `id` を `external_id` として保持し、重複作成せず更新する。

本リリースでは取り込みAPIと手動実行手順だけを本番へ反映する。
日次実行のCloud Scheduler jobはまだ作成しない。

#### 手動実行

営業ユーザーでログインしてtokenを取得し、取り込みAPIを実行する。

```bash
TOKEN="$(curl -s -X POST 'https://frichy-322534405950.asia-northeast1.run.app/api/auth/login' \
  -H 'Content-Type: application/json' \
  -d '{"email":"sales@frichy.jp","password":"sales123"}' | jq -r '.token')"

curl -s -X POST 'https://frichy-322534405950.asia-northeast1.run.app/api/jobs/import/external?limit=10' \
  -H "Authorization: Bearer ${TOKEN}"
```

ローカルや一時実行用CLI:

```bash
EXTERNAL_PROJECTS_API_KEY='<external-api-key>' npm run jobs:import:external
```

#### 日次実行を開始する場合

運用開始時は JST 08:00 と 20:00 に実行する。
Cloud Scheduler jobを作成するまでは自動実行されない。

```bash
IMPORT_SECRET="$(gcloud secrets versions access latest \
  --project frichy \
  --secret frichy-prod-external-projects-import-secret)"

gcloud scheduler jobs create http frichy-external-project-import \
  --project frichy \
  --location asia-northeast1 \
  --schedule '0 8,20 * * *' \
  --time-zone 'Asia/Tokyo' \
  --uri 'https://frichy-322534405950.asia-northeast1.run.app/api/jobs/import/external' \
  --http-method POST \
  --headers "X-Job-Import-Secret=${IMPORT_SECRET}"
```

作成後は以下で手動実行確認する。

```bash
gcloud scheduler jobs run frichy-external-project-import \
  --project frichy \
  --location asia-northeast1
```

### 12.8 期限切れ案件・応募の自動削除

`POST /api/jobs/cleanup-expired` は、掲載から30日を超えた案件本体を削除する。応募済み案件はスナップショットで3か月まで本人へ表示し、3か月超で期限切れ表示、5か月超で応募レコードを削除する。成約した応募は例外として掲載から365日まで本人のみ閲覧できる。
Cloud Scheduler job `frichy-job-cleanup-expired` は、GitHub Actions `Deploy Cloud Run` のデプロイ後に作成または更新され、JST 21:00 に毎日実行される。

手動実行する場合:

```bash
CLEANUP_SECRET="$(gcloud secrets versions access latest \
  --project frichy \
  --secret frichy-prod-job-cleanup-secret)"

curl -s -X POST 'https://frichy-322534405950.asia-northeast1.run.app/api/jobs/cleanup-expired' \
  -H "X-Job-Cleanup-Secret=${CLEANUP_SECRET}"
```

Schedulerを手動実行する場合:

```bash
gcloud scheduler jobs run frichy-job-cleanup-expired \
  --project frichy \
  --location asia-northeast1
```

### 12.9 未読チャットメールの日次送信

`POST /api/messages/unread-email-digest` は、未読チャットがあるユーザーに日次メールを送る。
`unread_chat_email_logs` でユーザーごとの送信日を記録し、同じ日には再送しない。送信失敗時も `failed` として記録し、再送は行わずCloud Runログへ出力する。

Cloud Scheduler job `frichy-unread-chat-email-digest` は、GitHub Actions `Deploy Cloud Run` のデプロイ後に作成または更新され、JST 13:00 に毎日実行される。

手動実行する場合:

```bash
UNREAD_CHAT_EMAIL_SECRET="$(gcloud secrets versions access latest \
  --project frichy \
  --secret frichy-prod-unread-chat-email-secret)"

curl -s -X POST 'https://frichy-322534405950.asia-northeast1.run.app/api/messages/unread-email-digest' \
  -H "X-Unread-Chat-Email-Secret=${UNREAD_CHAT_EMAIL_SECRET}"
```

Schedulerを手動実行する場合:

```bash
gcloud scheduler jobs run frichy-unread-chat-email-digest \
  --project frichy \
  --location asia-northeast1
```

### 12.10 APIエラーログの週次出力

APIで発生したエラーは `api_error_logs` に保存される。
`POST /api/logs/export-weekly` は直近7日分のエラーログをJSONL形式でGCSへ保存する。
出力先は `LOG_EXPORT_BUCKET_NAME` を優先し、未設定の場合は `GCS_BUCKET_NAME` を使う。

Cloud Scheduler job `frichy-api-error-log-export-weekly` は、GitHub Actions `Deploy Cloud Run` のデプロイ後に作成または更新され、毎週月曜 JST 03:00 に実行される。

手動実行する場合:

```bash
LOG_EXPORT_SECRET="$(gcloud secrets versions access latest \
  --project frichy \
  --secret frichy-prod-log-export-secret)"

curl -s -X POST 'https://frichy-322534405950.asia-northeast1.run.app/api/logs/export-weekly' \
  -H "X-Log-Export-Secret=${LOG_EXPORT_SECRET}"
```

Schedulerを手動実行する場合:

```bash
gcloud scheduler jobs run frichy-api-error-log-export-weekly \
  --project frichy \
  --location asia-northeast1
```

### 12.11 rollback手順

本番デプロイ後に重大な問題が出た場合は、Cloud Runの直前の正常revisionへtrafficを戻す。

1. Google Cloud ConsoleでCloud Run service `frichy` を開く。
2. `Revisions` から直前の正常revisionを選ぶ。
3. そのrevisionへtrafficを100%割り当てる。
4. 本番URLで `/api/health` と主要画面を確認する。
5. 原因修正後、通常の本番デプロイ手順で再リリースする。

DB migrationを伴うリリースをrollbackする場合、アプリrevisionだけ戻してもDB schemaは戻らない。
破壊的migrationを含む場合は、事前にDB rollback手順を個別に用意する。

### 12.9 関連コマンド

| コマンド | 内容 |
| -------- | ---- |
| `npm run build` | Nuxtアプリをビルド |
| `npm run preview` | ビルド済みアプリをローカルプレビュー |
| `npm run generate` | Vercel向け静的生成 |
| `npm run api:build` | バックエンドTypeScriptをコンパイル |
| `npm run api:start` | コンパイル済みAPIを起動 |
| `npm run gcp:build` | Cloud Run container build内で使う本番向けbuild |
| `npm run gcp:start` | Cloud Run runtimeでAPIを起動 |
| `npm run jobs:import:external` | 外部案件APIから案件を手動取り込み |

`npm run generate` / `npm run build` / `npm run typecheck` は、Nuxtの古いlockでCIやVercel buildが止まらないよう `NUXT_IGNORE_LOCK=1` を自動付与する。

## 13. デモログイン

| ロール | メールアドレス           | パスワード     |
| ------ | ------------------------ | -------------- |
| 求職者 | `freelancer@example.com` | `freelance123` |
| 営業   | `sales@frichy.jp`      | `sales123`     |

## 14. macOSでNuxt/Vite socketエラーが出る場合

このプロジェクトでは `Frontend/scripts/nuxt-short-tmp.mjs` を経由してNuxtを起動し、`TMPDIR=/tmp` を自動設定する。直接 `npx nuxt dev` は使わず `npm run dev` を使用する。

キャッシュ削除:

```bash
rm -rf Frontend/.nuxt Frontend/.output node_modules/.vite
npm run dev
```

## 15. データ移行・暗号化移行

既存の平文または旧形式の個人情報を暗号化するためのスクリプトが用意されている。

```bash
npm run db:encrypt-pii
```

実行前に必ずDBバックアップを取得し、`DATA_ENCRYPTION_KEY` が正しいことを確認する。
