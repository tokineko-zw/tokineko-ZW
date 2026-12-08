# 時猫觀象（TOKINEKO）Ubuntu 24.04 一鍵部署手冊

適用規格：**Ubuntu 24.04 64 位 · 8GB 內存 · 150GB 磁盤**（可輕鬆同時跑「時猫觀象網站 ＋ Caddy 自動 HTTPS ＋ n8n 自動化」，後續還保留約 5–6GB 餘裕可視需要加裝 Dify）。

---

## 第 1 步｜在網域商新增 2 筆 DNS A 紀錄（若有網域）
到你的網域商（Cloudflare / Namecheap / 阿里雲等）新增兩條 A 紀錄指向你的伺服器 IP：
- `@`（或 `www`）→ 你的伺服器公網 IP（例如 `tokineko.com`）
- `n8n` → 你的伺服器公網 IP（例如 `n8n.tokineko.com`）

> 若還沒買網域，可先留空 `APP_DOMAIN`，直接透過 `http://你的伺服器IP` 瀏覽。

---

## 第 2 步｜SSH 登入 Ubuntu 24.04，一鍵安裝 Docker 與防火牆
登入你的伺服器終端機後，整段複製貼上執行：

```bash
sudo apt update && sudo apt install -y curl git ufw
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
```

---

## 第 3 步｜上傳／拉取專案並設定 `.env`
將本專案放到 `/opt/tokineko`（透過 `git clone` 或 SFTP 上傳皆可），進入目錄後建立 `.env`：

```bash
cd /opt/tokineko
cp .env.example .env
nano .env
```

在 `.env` 裡填好以下幾項即可（其餘留空）：
- `APP_DOMAIN=你的主網域`（例如 `tokineko.com`）
- `N8N_DOMAIN=n8n.你的主網域`（例如 `n8n.tokineko.com`）
- `APP_URL=https://你的主網域`
- `ADMIN_PASSWORD=設定一組你自己的強密碼`
- 額外加一行 `SESSION_SECRET=`，值可用指令 `openssl rand -hex 32` 現場產生一組 64 位隨機碼貼上

按 `Ctrl + O` → `Enter` 儲存，再按 `Ctrl + X` 離開。

---

## 第 4 步｜一鍵啟動網站 ＋ n8n ＋ 自動 HTTPS 免費憑證

```bash
docker compose up -d --build
```

等待約 1–2 分鐘建置完成後，檢查狀態：

```bash
docker compose ps
```

只要看到 `tokineko-web`、`tokineko-n8n`、`tokineko-caddy` 都是 `Up`，就完成了！
- 網站首頁：`https://你的主網域`
- 站長後台：`https://你的主網域/admin`（裡面可一鍵管理文章、LINE/微信二維碼、一客一碼解鎖碼）
- 社群傳送門：`https://你的主網域/tokineko`
- n8n 自動化：`https://n8n.你的主網域`（在 n8n 裡呼叫排盤或發文 API 可直接填內網地址 `http://tokineko:3000/api/automation/...`，更快更省流量）

---

## 第 5 步｜開啟每日自動備份（保護文章、設定與解鎖碼資料）
所有資料都存在 `/opt/tokineko/data/cms-store.json`，執行以下指令開啟每天凌晨 3 點自動備份（保留最近 14 天）：

```bash
mkdir -p /opt/tokineko/backups
(crontab -l 2>/dev/null; echo '0 3 * * * cp /opt/tokineko/data/cms-store.json /opt/tokineko/backups/cms-store-$(date +\%F).json && find /opt/tokineko/backups -name "cms-store-*.json" -mtime +14 -delete') | crontab -
```

---

## 之後更新網站程式碼怎麼辦？
```bash
cd /opt/tokineko
git pull
docker compose up -d --build tokineko
```
（只會重建網站容器，`./data/cms-store.json` 與 `n8n` 資料都會完整保留！）
