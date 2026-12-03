# คู่มือติดตั้งระบบบน Lab PC (สัปดาห์ที่ 1)

เป้าหมาย: Lab PC 1 เครื่องเป็น Target Server (IIS + PostgreSQL) และเปิด Wi-Fi AP ให้เครื่อง Attacker เชื่อมเข้ามาในวงเครือข่ายเฉพาะกลุ่ม

## 1. ติดตั้ง IIS บน Lab PC (Windows)

1. เปิด Control Panel > Programs > Turn Windows features on or off
2. เลือก Internet Information Services > World Wide Web Services ให้ครบ โดยเฉพาะ:
   - Common HTTP Features (Static Content, Default Document)
   - Application Development Features (ตามค่าเริ่มต้น ไม่ต้องเปิด CGI/ASP รุ่นเก่า)
   - Health and Diagnostics > HTTP Logging (จำเป็นสำหรับ IIS Log)
   - Security > Request Filtering
3. กด OK แล้วทดสอบเปิด `http://localhost` ต้องเห็นหน้า IIS Welcome

## 2. ติดตั้ง .NET 11 Hosting Bundle (สำหรับ ASP.NET Core บน IIS)

1. ดาวน์โหลด ".NET 11 Hosting Bundle" จากเว็บไซต์ Microsoft (dotnet.microsoft.com > Download > ASP.NET Core Runtime > Hosting Bundle)
2. ติดตั้งแล้วรีสตาร์ท IIS ด้วยคำสั่งผู้ดูแลระบบ: `iisreset`
3. ตรวจใน IIS Manager > Modules ต้องมี `AspNetCoreModuleV2`

## 3. ติดตั้ง PostgreSQL

ทางเลือก A (ติดตั้งตรง): ดาวน์โหลด PostgreSQL 16 จาก postgresql.org ติดตั้ง ตั้งรหัสผ่านผู้ใช้ postgres แล้วรันสคริปต์ `database/schema.postgresql.sql` ด้วย pgAdmin หรือ `psql`
ทางเลือก B (Docker): `docker compose -f database/docker-compose.postgres.yml up -d`

จากนั้นตรวจไฟล์ `webapp/appsettings.json` (หรือในโฟลเดอร์ Publish) ให้ตรงกับเครื่อง:

```json
"Database": {
  "Provider": "postgres",
  "PostgresConnection": "Host=localhost;Port=5432;Database=grp2lab;Username=grp2;Password=Grp2Lab!2026"
}
```

โปรแกรมจะสร้างตาราง `users_weak`, `users_moderate`, `users_strong`, `auth_logs` และบัญชีทดสอบให้อัตโนมัติเมื่อเปิดเว็บครั้งแรก ไม่ต้อง Insert เอง

## 4. Publish เว็บขึ้น IIS

เครื่องที่มีโค้ด (เครื่องตัวเองหรือ Lab PC) รัน:

```powershell
dotnet publish webapp/Grp2Lab.csproj -c Release -o publish
```

ไฟล์ `web.config` สำหรับ IIS จะถูกสร้างให้อัตโนมัติในโฟลเดอร์ `publish`
นำโฟลเดอร์ `publish` ไปวางที่ Lab PC เช่น `C:\inetpub\grp2lab` แล้วทำใน IIS Manager:

1. Sites > Add Website: ชื่อ `Grp2Lab`, Physical path = โฟลเดอร์ publish, Port = 80
2. Application Pools > เลือก Pool ของเว็บ > .NET CLR version = No Managed Code
3. ให้สิทธิ์โฟลเดอร์แก่ `IIS AppPool\<ชื่อ Pool>`: Modify (จำเป็นสำหรับเขียน `logs\auth.log` และไฟล์ฐานข้อมูลสำรอง)
4. ทดสอบ `http://localhost/Login1`, `/Login2`, `/Login3`, `/Success`, `/health` (ต้องได้ `{"status":"ok","dbProvider":"postgres"}`)

## 5. ตั้งค่า Wi-Fi Access Point (วงเครือข่ายเฉพาะกลุ่ม)

ทางเลือกที่ง่ายที่สุดบน Windows 10/11 ของ Lab PC:

1. Settings > Network & Internet > Mobile hotspot > เปิด On
2. ตั้งชื่อเครือข่าย (SSID) เช่น `Grp2-Lab` และรหัสผ่าน Wi-Fi ของกลุ่ม (บันทึกค่า SSID นี้ลงรายงาน)
3. ตรวจ IP ของ Lab PC ในวง Hotspot (ปกติ `192.168.137.1`) ด้วยคำสั่ง `ipconfig`
4. เปิด Windows Firewall ให้ Port 80 เข้าได้: New Rule > Port > TCP 80 > Allow (จำกัดเฉพาะวง Lab)
5. ให้เครื่อง Attacker ต่อ Wi-Fi นี้ แล้วเปิด `http://192.168.137.1/Login1` ต้องเห็นหน้า Login

ถ้าห้อง Lab มี Router/AP แยก ให้เชื่อม Lab PC เข้า AP ด้วยสาย Ethernet ตามแผนภาพโจทย์ และใช้ IP ที่ได้รับจาก AP แทน
หลักสำคัญ: เป็นเครือข่ายแยก (Isolated) ไม่เชื่อมต่ออินเทอร์เน็ตหรือเครือข่ายมหาวิทยาลัยระหว่างทดสอบการโจมตี

## 6. ตรวจสอบ Log ทั้ง 2 ชั้น (เกณฑ์ข้อ 3)

- IIS Log: `C:\inetpub\logs\LogFiles\W3SVC<site-id>\u_exYYMMDD.log` (มี Timestamp, Client IP, URL, HTTP Status)
- Application Auth Log: ไฟล์ `logs\auth.log` ในโฟลเดอร์เว็บ และตาราง `auth_logs` ใน PostgreSQL
  รูปแบบ: `Timestamp | Client IP | Page | Username | SUCCESS/FAILED | Reason | User-Agent`

เปิดเว็บแล้ว Login ถูก 1 ครั้ง ผิด 1 ครั้ง จากนั้นตรวจว่าทั้ง 2 Log มีรายการครบ ก่อนเริ่มสัปดาห์ที่ 2

## ปัญหาที่พบบ่อย

- เปิดเว็บแล้วได้ 500.30: ยังไม่ติดตั้ง Hosting Bundle หรือยังไม่ `iisreset` หลังติดตั้ง
- เชื่อม PostgreSQL ไม่ได้: ตรวจ Service `postgresql-x64-16` ว่าทำงานอยู่ และรหัสผ่านใน Connection String ตรงกับตอนติดตั้ง
- Attacker เปิดเว็บไม่ได้: ตรวจว่าต่อ Wi-Fi วงเดียวกัน, IP Server ถูกต้อง และ Firewall เปิด Port 80 แล้ว
- หน้า Login 3 ล็อกบัญชีค้าง 15 นาทีระหว่างซ้อม: รอครบเวลา หรือรีเซ็ตค่า `failed_attempts`/`lockout_until` ในตาราง `users_strong`
