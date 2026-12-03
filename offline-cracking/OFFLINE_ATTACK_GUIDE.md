# คู่มือ Offline Dictionary Attack (Part 2, +5 คะแนน)

สถานการณ์จำลอง: ผู้โจมตี Dump ตารางผู้ใช้จากฐานข้อมูลได้แล้ว นำค่า Hash มาถอดรหัสแบบออฟไลน์
ไม่ต้องยิงผ่านหน้าเว็บ จึงไม่ติด Network Latency และไม่ติด Account Lockout อีกต่อไป
สิ่งเดียวที่ป้องกันได้คืออัลกอริทึม Hash ที่ "ช้าโดยออกแบบ" เช่น Bcrypt

## ขั้นที่ 1: เตรียม Wordlist ขนาดใหญ่ (>= 10 ล้านรายการ)

แหล่งข้อมูลตามคู่มือ (เลือก 1 ชุด):

- RockYou (`rockyou.txt`, ประมาณ 14,344,391 รายการ, 139 MB): https://github.com/brannondorsey/naive-hashcat/releases/download/data/rockyou.txt
- Weakpass: https://weakpass.com/
- SecLists Passwords: https://github.com/danielmiessler/SecLists/tree/master/Passwords

คำสั่งที่เตรียมไว้ (โฟลเดอร์ `wordlist/`):

```powershell
powershell -ExecutionPolicy Bypass -File .\wordlist\download_wordlist.ps1
powershell -ExecutionPolicy Bypass -File .\wordlist\verify_wordlist.ps1
```

บน Linux/WSL ใช้ `wc -l rockyou.txt` และ `head -n 5 rockyou.txt` แทนได้
ถ่ายภาพหน้าจอผลการนับบรรทัดไว้แนบรายงาน Section 3B.1

## ขั้นที่ 2: Export ค่า Hash จากฐานข้อมูล

เปิดหน้า `http://<SERVER_IP>/ExportHashes` บนเว็บ Lab แล้วดาวน์โหลด:

- `hashes_md5.txt` (Login Page 1)
- `hashes_sha256.txt` (Login Page 2)
- `hashes_bcrypt.txt` (Login Page 3)

หรือ Query ตรงจาก PostgreSQL:

```sql
SELECT username, password_hash FROM users_weak;
SELECT username, password_hash FROM users_moderate;
SELECT username, password_hash FROM users_strong;
```

## ขั้นที่ 3: รัน Hashcat หรือ John the Ripper

ติดตั้ง: Hashcat จาก https://hashcat.net/hashcat/ หรือ John จาก https://www.openwall.com/john/
(บน Kali Linux มีติดตั้งมาให้แล้วทั้งคู่) บันทึก CPU/GPU และเวอร์ชันเครื่องมือไว้ในรายงาน

### Hashcat

```bash
# MD5 (โหมด 0) - คาดว่าแตกได้ภายในไม่กี่วินาที
hashcat -m 0 -a 0 hashes_md5.txt rockyou.txt --potfile-path grp2.pot

# SHA-256 (โหมด 1400) - เร็วกว่า MD5 เล็กน้อย แต่ยังแตกได้เร็วมาก
hashcat -m 1400 -a 0 hashes_sha256.txt rockyou.txt --potfile-path grp2.pot

# Bcrypt (โหมด 3200) - ช้ามาก คาดว่าไม่แตกภายในเวลาทดสอบ (หยุดหลัง 10 นาทีแล้วบันทึกว่า Not Cracked)
hashcat -m 3200 -a 0 hashes_bcrypt.txt rockyou.txt --potfile-path grp2.pot

# แสดงรหัสผ่านที่แตกได้
hashcat -m 0 hashes_md5.txt --show --potfile-path grp2.pot
hashcat -m 1400 hashes_sha256.txt --show --potfile-path grp2.pot
hashcat -m 3200 hashes_bcrypt.txt --show --potfile-path grp2.pot
```

### John the Ripper (ทางเลือก)

```bash
john --format=raw-md5 --wordlist=rockyou.txt hashes_md5.txt
john --format=raw-sha256 --wordlist=rockyou.txt hashes_sha256.txt
john --format=bcrypt --wordlist=rockyou.txt hashes_bcrypt.txt
john --show --format=raw-md5 hashes_md5.txt
```

## ขั้นที่ 4: บันทึกผลลงตารางรายงาน Section 3B.2

บันทึกทุกแถว: ตัวอย่าง Hash, คำสั่ง/โหมดที่ใช้, Hashrate เฉลี่ย (H/s), เวลาที่ใช้, สถานะ Cracked/Not Cracked
ค่าที่คาดหวัง (ขึ้นกับ CPU/GPU ของเครื่องที่ใช้ทดสอบ):

- MD5: Hashrate ระดับ MH/s ขึ้นไป, แตก `user1` ได้แทบจะทันทีเพราะ `123456` อยู่ต้นไฟล์ RockYou
- SHA-256: Hashrate ใกล้เคียง MD5, แตก `user2` ได้เร็วเช่นกัน
- Bcrypt: Hashrate ระดับร้อย-พัน H/s เท่านั้น, ประเมินเวลาแตกเกินอายุการใช้งานจริง ให้หยุดหลัง 10 นาทีแล้วสรุปว่า Not Cracked

## ขั้นที่ 5: วิเคราะห์ (เขียนลง Section 4)

เหตุผลที่ผลต่างกัน: MD5/SHA-256 ออกแบบมาให้คำนวณเร็ว (ใช้เช็กความถูกต้องของไฟล์) จึงลองได้หลายล้านครั้งต่อวินาที
ส่วน Bcrypt มี Cost Factor (12 = ทำซ้ำ 2^12 รอบ) และ Salt ในตัว ทำให้การลองแต่ละครั้งช้ากว่ามาก
การป้องกันเชิงระบบ: ใช้ Bcrypt/Argon2id, บังคับรหัสผ่านยาวและซับซ้อน, เปิด MFA และเฝ้าระวังการรั่วไหลของฐานข้อมูล
