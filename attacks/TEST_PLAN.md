# แผนการทดสอบ (สัปดาห์ที่ 2)

แทน `<SERVER_IP>` ด้วย IP ของ Lab PC ในวง Wi-Fi Lab เช่น `192.168.137.1`
ทุกการทดสอบให้ถ่ายภาพหน้าจอและเก็บ Log ประกอบตามที่ระบุในรายงาน

## 1. Normal Login Test (N-01 ถึง N-06)

เปิดเบราว์เซอร์จากเครื่อง Attacker ทดสอบทีละหน้า: รหัสถูกต้องเข้า `/Success` (เห็นชื่อผู้ใช้และหน้า Login ต้นทาง) รหัสผิดต้องค้างหน้าเดิมพร้อมข้อความแจ้งเตือน

| Test ID | หน้า | กรณี | บัญชี |
| :--- | :--- | :--- | :--- |
| N-01 | /Login1 | Valid | user1 / 123456 |
| N-02 | /Login1 | Invalid | user1 / wrongpass |
| N-03 | /Login2 | Valid | user2 / password |
| N-04 | /Login2 | Invalid | user2 / wrongpass |
| N-05 | /Login3 | Valid | user3 / S3cure!Grp2#2026 |
| N-06 | /Login3 | Invalid | user3 / wrongpass |

ตรวจ Log หลังทดสอบ: `Get-Content <โฟลเดอร์เว็บ>\logs\auth.log -Tail 20`

## 2. Online Password Attacks (อย่างน้อย 3 รูปแบบ ครอบคลุม 3 หน้า)

ติดตั้งเครื่องมือบนเครื่อง Attacker: `cd attacks` แล้ว `pip install -r requirements.txt`

```powershell
# A-01 Dictionary Attack (ทำครบทั้ง 3 หน้า)
python dictionary_attack.py --url http://<SERVER_IP>/Login1 --user user1 --wordlist small_wordlist.txt
python dictionary_attack.py --url http://<SERVER_IP>/Login2 --user user2 --wordlist small_wordlist.txt
python dictionary_attack.py --url http://<SERVER_IP>/Login3 --user user3 --wordlist small_wordlist.txt

# A-02 Brute Force Attack (สาธิตข้อจำกัดของการโจมตี Online)
python brute_force_attack.py --url http://<SERVER_IP>/Login1 --user user1 --charset digits --length 4 --max-attempts 200

# A-03 SQL Injection Auth Bypass (ทำครบทั้ง 3 หน้าเพื่อเปรียบเทียบ)
python sqli_bypass.py --url http://<SERVER_IP>/Login1
python sqli_bypass.py --url http://<SERVER_IP>/Login2
python sqli_bypass.py --url http://<SERVER_IP>/Login3

# A-04 Password Spraying (รูปแบบเสริม)
python password_spraying.py --url http://<SERVER_IP>/Login1 --users user1,alice,bob
```

ผลที่คาดหวัง: A-01 เจาะ Page 1-2 สำเร็จแต่ Page 3 ถูก Lockout หยุดไว้, A-03 สำเร็จเฉพาะ Page 1, A-02 ไม่สำเร็จภายในจำนวนครั้งที่จำกัดเพราะ Online Attack ช้า

เครื่องมือมาตรฐานที่ใช้แทนสคริปต์ Python ได้ (บันทึกชื่อเครื่องมือในรายงาน): Hydra (`hydra -l user1 -P small_wordlist.txt <SERVER_IP> http-post-form "/Login1:Username=^USER^&Password=^PASS^:F=ไม่ถูกต้อง"`) หรือ Burp Suite Intruder

## 3. Offline Dictionary Attack (Part 2)

ทำตาม `attacks/OFFLINE_ATTACK_GUIDE.md` สรุปขั้น: โหลด RockYou และนับบรรทัด (`wordlist/`), Export Hash จากหน้า `/ExportHashes`, รัน Hashcat โหมด 0/1400/3200, บันทึก Hashrate และเวลา ถ้าไม่มี Hashcat ให้ใช้ `attacks/offline_speed_demo.py` วัดความเร็วพื้นฐานประกอบ แล้วระบุเครื่องมือจริงในรายงานตามที่ห้อง Lab มีให้

## 4. เก็บหลักฐานก่อนเขียนรายงาน

- ภาพหน้าจอ: หน้า Login 3 หน้า, หน้า Success (3 ครั้งจาก 3 หน้า), ผลสคริปต์โจมตีแต่ละรูปแบบ, ผล Hashcat/John, ผลนับ Wordlist
- ข้อความ Log: IIS Log และ `auth.log` ช่วงเวลาที่ทดสอบและช่วงที่โจมตี (เห็นความถี่ FAILED สูงผิดปกติและเหตุการณ์ Account Locked)
- นำผลทั้งหมดกรอกลง `report/SUBMISSION_Grp2.md` (มีผลทดสอบบนเครื่องเตรียม Lab กรอกไว้เป็นตัวอย่างแล้ว ให้แทนด้วยค่าจริงของกลุ่ม)
