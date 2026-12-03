# ดาวน์โหลด RockYou Wordlist (ประมาณ 14.3 ล้านรายการ / 139 MB) สำหรับ Part 2
# ใช้งาน: powershell -ExecutionPolicy Bypass -File .\download_wordlist.ps1
# แหล่งข้อมูลตามคู่มือ Lab: https://github.com/brannondorsey/naive-hashcat/releases/download/data/rockyou.txt
$ErrorActionPreference = "Stop"
$url = "https://github.com/brannondorsey/naive-hashcat/releases/download/data/rockyou.txt"
$out = Join-Path $PSScriptRoot "rockyou.txt"

if (Test-Path $out) {
    Write-Host "พบไฟล์ $out อยู่แล้ว ข้ามการดาวน์โหลด (ลบไฟล์เดิมก่อนถ้าต้องการโหลดใหม่)"
} else {
    Write-Host "กำลังดาวน์โหลด $url ..."
    curl.exe -L $url -o $out
    Write-Host "ดาวน์โหลดเสร็จ: $out"
}

$sizeMB = [math]::Round((Get-Item $out).Length / 1MB, 1)
Write-Host "ขนาดไฟล์: $sizeMB MB"
Write-Host "ขั้นต่อไป: รัน .\verify_wordlist.ps1 เพื่อนับจำนวนรายการ"
