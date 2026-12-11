# 舊振南官網 v2（多頁式 + Supabase）

```
前端（消費者）  index（一頁式購物流程）/ stores（門市地圖）/ login / account / gift .html
後台（內部）    /admin/   物流人員、內部員工、主管（依角色顯示不同功能）
資料庫          Supabase（資訊人員）：資料表、權限規則、稽核紀錄
```

## 一、上傳到 GitHub
```bash
cd jiuzhennan
git init -b main && git add . && git commit -m "init"
git remote add origin https://github.com/你的帳號/你的repo.git
git push -u origin main
```
push 之前請確認 `assets/config.js` 只有 URL 與 anon key（絕不能放 service_role）。

## 二、建立 Supabase 資料庫
1. 在 Supabase 建專案。Authentication → Providers → Email：開啟 **Confirm email**，密碼最短長度設 **10**。
2. 第一次手動套用：`supabase login` → `supabase init`（若沒有 config.toml）→ `supabase link --project-ref 專案ID` → `supabase db push`。
3. 之後自動化：GitHub repo → Settings → Secrets → 新增 `SUPABASE_ACCESS_TOKEN`、`SUPABASE_DB_PASSWORD`、`SUPABASE_PROJECT_REF`。以後只要 push `supabase/migrations/` 的變更，就會自動更新資料庫。
4. 把 Project URL 與 anon key（Project Settings → API）填進 `assets/config.js`。

## 三、新增內部員工（只有資訊人員在 Supabase 做）
Authentication → Users → Add user（勾選 Auto confirm），再到 SQL Editor：
```sql
insert into public.staff(user_id, role, name)
select id, 'logistics', '王小明' from auth.users where email = 'wang@公司.com';
-- role：logistics 物流 / staff 內部員工 / manager 主管
```
| 角色 | 能做的事 |
|---|---|
| logistics 物流 | 只看到「已付款後」訂單的收件資訊，更新物流狀態、單號 |
| staff 內部員工 | 另外可看全部訂單、修改訂單狀態 |
| manager 主管 | 另外可管理商品價格、查看稽核紀錄 |

## 四、部署網站
建議用 **Cloudflare Pages 或 Netlify** 連到這個 GitHub repo（根目錄直接發布，不需要 build）。它們會套用 `_headers`（CSP、HSTS、防點擊劫持）。
GitHub Pages 無法設定這些安全標頭，不建議用於正式上線。

## 安全設計
- 所有資料表開啟 RLS 並收回預設權限；前端無法直接新增或修改訂單，只能呼叫資料庫函式，金額、格數、品項由資料庫驗證。
- 員工身分存在 `staff` 表，沒有任何前端可寫入；物流角色看不到訂購人 Email 與金額。
- 祝福頁代碼為 12 碼隨機值，查詢、回覆、追蹤事件皆有頻率限制（依 IP／會話，盡力而為）。
- 訂單、物流、商品、員工的修改與刪除寫入 `audit_log`。
- 前端一律用 `textContent` 輸出（防 XSS）、嚴格 CSP、後台閒置 15 分鐘自動登出、關閉分頁即登出。

## 建議的下一步
後台報表（流量、QR 掃描、回禮統計）、確認信 Email（Supabase Edge Function + Brevo）、員工雙重驗證（MFA）、商品管理頁。
`events` 表已經在收集流量與掃描資料。
