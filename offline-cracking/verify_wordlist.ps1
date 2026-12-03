# ตรวจสอบ Wordlist: ขนาดไฟล์ จำนวนบรรทัด และตัวอย่าง 5 บรรทัดแรก (หลักฐานสำหรับรายงาน Section 3B.1)
# ใช้งาน: powershell -ExecutionPolicy Bypass -File .\verify_wordlist.ps1 [-Path .\rockyou.txt]
param([string]$Path = (Join-Path $PSScriptRoot "rockyou.txt"))
$ErrorActionPreference = "Stop"

if (-not (Test-Path $Path)) { throw "ไม่พบไฟล์ $Path - รัน download_wordlist.ps1 ก่อน" }

$item = Get-Item $Path
Write-Host "File: $($item.FullName)"
Write-Host "Size: $([math]::Round($item.Length / 1MB, 1)) MB ($($item.Length) bytes)"

Write-Host "กำลังนับจำนวนบรรทัด (ไฟล์ใหญ่ อาจใช้เวลาสักครู่)..."
$count = 0
$reader = [System.IO.File]::OpenText($item.FullName)
try { while ($null -ne $reader.ReadLine()) { $count++ } } finally { $reader.Close() }
Write-Host "Total entries (lines): $count"
if ($count -ge 10000000) { Write-Host "PASS: ครบเกณฑ์ >= 10,000,000 รายการ" } else { Write-Host "FAIL: ยังไม่ถึงเกณฑ์ 10,000,000 รายการ" }

Write-Host "--- ตัวอย่าง 5 บรรทัดแรก ---"
Get-Content $Path -TotalCount 5
Write-Host "--- จบการตรวจสอบ (ถ่ายภาพหน้าจอส่วนนี้แนบรายงาน) ---"
