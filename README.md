# SECURA — Grp2 Build & Breach (Node.js Edition)

ชุด Lab งานกลุ่ม Grp2 รายวิชาความมั่นคงปลอดภัยทางคอมพิวเตอร์ (Computer Security)
เว็บเซิร์ฟเวอร์เป้าหมายที่มีหน้า Login 3 ระดับความปลอดภัย สำหรับทดสอบ Normal Login,
Online Password Attacks และ Offline Dictionary Attack

> ⚠️ ใช้เฉพาะในเครือข่าย Lab ที่แยกเฉพาะกลุ่ม (Isolated Network) เท่านั้น
> ห้ามนำระบบที่มีช่องโหว่โดยตั้งใจนี้ไปเชื่อมต่ออินเทอร์เน็ตหรือเครือข่ายจริง

## สถาปัตยกรรม (หลัง Redesign / Migrate)

| ส่วน | เทคโนโลยี |
| :--- | :--- |
| Application Layer (หลังบ้าน) | **Node.js + Express + EJS** |
| Database | **PostgreSQL 16 บน Docker** (host port 5433) |
| Password (Login 1/2/3) | MD5 (Weak) · SHA-256 (Moderate) · Bcrypt cost 12 (Strong) |
| UI / Design | **Cybersecurity Command-Center Design System** (navy + cyan, อิงโฟลเดอร์ Skills) |

โครงสร้างโฟลเดอร์อิงตาม PM Skill (`Skills/skill.md`): `web/ database/ infra/ attacks/ offline-cracking/`

```text
dev-area/
├── .env.example            # ตัวอย่างค่า config (ไม่มีความลับจริง)
├── .gitignore
├── README.md
├── web/                    # Web Developer + SecOps : Node.js app
│   ├── server.js
│   ├── src/ (config, db, passwords, logger, routes)
│   ├── views/ (EJS) · public/css/site.css (design system)
│   └── logs/
├── database/               # DBA : schema.sql, seed_data.sql, docker-compose
├── infra/                  # Infra Admin : web.config, SETUP_IIS.md
├── attacks/                # Red Team Online : dictionary/brute/spraying/sqli
└── offline-cracking/       # Red Team Offline : hashcat/john guide, wordlist tools
```

## เริ่มใช้งานเร็ว (Quick Start)

```powershell
# 1) เปิดฐานข้อมูล PostgreSQL ด้วย Docker
docker compose -f database/docker-compose.postgres.yml up -d

# 2) ตั้งค่า env แล้วติดตั้ง dependencies ของ Node
copy .env.example .env     # แล้วแก้ค่า DB_PASS ให้ตรงกับ docker-compose (Grp2Lab!2026)
cd web
npm install

# 3) รันเว็บแอป (จะสร้างตาราง + seed บัญชีทดสอบให้อัตโนมัติ)
npm start
# เปิด http://127.0.0.1:5080
```

ตรวจสุขภาพระบบ: `GET /health` → `{"status":"ok","dbProvider":"postgres","db":"up"}`

## บัญชีทดสอบ

| หน้า Login | Username / Password | อัลกอริทึม | กลไกป้องกัน |
| :--- | :--- | :--- | :--- |
| Login 1 (Weak) | `user1 / 123456` | Unsalted MD5 | ไม่มี + มีช่องโหว่ SQLi |
| Login 2 (Moderate) | `user2 / password` | Unsalted SHA-256 | Parameterized Query |
| Login 3 (Strong) | `user3 / S3cure!Grp2#2026` | Bcrypt (cost 12) | Account Lockout 5/15 นาที + Validation |

บัญชีเสริม (Password Spraying): `alice`, `bob` — รหัสผ่าน Page 1-2 เป็นคำยอดนิยมใน RockYou,
ส่วน Page 3 เป็นรหัสผ่านซับซ้อนที่ไม่มีใน Wordlist

## ทดสอบการโจมตี (Red Team)

```powershell
cd attacks
pip install -r requirements.txt
python dictionary_attack.py --url http://127.0.0.1:5080/Login1 --user user1 --wordlist small_wordlist.txt
python sqli_bypass.py --url http://127.0.0.1:5080/Login1   # สำเร็จเฉพาะ Login1
python sqli_bypass.py --url http://127.0.0.1:5080/Login2   # ถูกป้องกัน
```

ผลที่คาดหวัง: Login1 ถูกเจาะด้วย Dictionary + SQLi · Login2 กัน SQLi ได้ · Login3 ถูก Lockout
ตัดจบการโจมตีออนไลน์ · Offline cracking เร็วมากกับ MD5/SHA-256 แต่ช้ามากกับ Bcrypt

## หมายเหตุด้านความปลอดภัย

ช่องโหว่ทั้งหมด (SQL string concatenation, MD5, verbose error) ถูกใส่ไว้ **โดยตั้งใจ**
เพื่อการเรียนรู้เท่านั้น · ไฟล์ `.env` จริงถูก gitignore ไว้ ไม่ commit รหัสผ่านจริงลง Git
