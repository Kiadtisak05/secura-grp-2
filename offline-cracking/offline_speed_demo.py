#!/usr/bin/env python3
"""
Offline Speed Demo: วัดความเร็วการถอด Hash แบบออฟไลน์ด้วย Python
ใช้ประกอบ/เตรียมความเข้าใจก่อนรัน Hashcat หรือ John ตัวจริง (Part 2)
- MD5 / SHA-256: ลองเทียบ Hash ทีละคำจาก Wordlist (เร็วมาก)
- Bcrypt: ใช้ฟังก์ชัน Verify จริง (ช้าโดยออกแบบ) จึงลองเพียงไม่กี่คำเพื่อวัด Hashrate

ตัวอย่าง:
  python offline_speed_demo.py --md5 hashes_md5.txt --sha256 hashes_sha256.txt --bcrypt hashes_bcrypt.txt --wordlist small_wordlist.txt
ไฟล์ hashes_*.txt ดาวน์โหลดได้จากหน้า /ExportHashes ของเว็บ Lab
"""
import argparse
import hashlib
import time

try:
    import bcrypt as bcrypt_lib
except ImportError:
    bcrypt_lib = None


def load_hashes(path):
    with open(path, encoding="utf-8") as fh:
        return [line.strip() for line in fh if line.strip()]


def crack_fast(wordlist, targets, digest_fn, label):
    target_set = set(targets)
    start = time.time()
    tried = 0
    found = {}
    for word in wordlist:
        tried += 1
        digest = digest_fn(word.encode()).hexdigest()
        if digest in target_set:
            found[digest] = word
            if len(found) == len(target_set):
                break
    elapsed = time.time() - start
    rate = tried / max(elapsed, 0.001)
    print(f"[{label}] tried={tried} found={len(found)}/{len(targets)} time={elapsed:.3f}s hashrate={rate:,.0f} H/s")
    for digest, word in found.items():
        print(f"    CRACKED {digest[:24]}... = {word!r}")
    return rate


def demo_bcrypt(wordlist, targets, max_tries=20):
    if bcrypt_lib is None:
        print("[Bcrypt] ข้าม: ยังไม่ได้ติดตั้งแพ็กเกจ bcrypt (pip install bcrypt) - ใช้ Hashcat/John แทนได้")
        return
    start = time.time()
    tried = 0
    found = 0
    for word in wordlist[:max_tries]:
        tried += 1
        for target in targets:
            if bcrypt_lib.checkpw(word.encode(), target.encode()):
                found += 1
                print(f"    CRACKED bcrypt = {word!r}")
    elapsed = time.time() - start
    checks = tried * len(targets)
    print(f"[Bcrypt] tried={checks} checks found={found} time={elapsed:.2f}s hashrate={checks / max(elapsed, 0.001):,.1f} H/s (เทียบ {max_tries} คำแรกของ Wordlist)")


def benchmark(rounds: int = 20000) -> None:
    """วัด Hashrate ดิบของแต่ละอัลกอริทึม (จำนวนครั้งต่อวินาที) บนเครื่องปัจจุบัน"""
    sample = b"Grp2Benchmark!123"
    for label, fn in [("MD5", hashlib.md5), ("SHA-256", hashlib.sha256)]:
        start = time.time()
        for _ in range(rounds):
            fn(sample).hexdigest()
        elapsed = time.time() - start
        print(f"[Benchmark {label}] {rounds / max(elapsed, 0.001):,.0f} H/s ({rounds} ครั้ง ใน {elapsed:.2f}s, Python ล้วน)")
    if bcrypt_lib is not None:
        hashed = bcrypt_lib.hashpw(sample, bcrypt_lib.gensalt(rounds=12))
        n = 10
        start = time.time()
        for _ in range(n):
            bcrypt_lib.checkpw(sample, hashed)
        elapsed = time.time() - start
        print(f"[Benchmark Bcrypt] {n / max(elapsed, 0.001):,.1f} H/s ({n} ครั้ง ใน {elapsed:.2f}s, Python ล้วน) - ช้ากว่า MD5 หลายแสนเท่า")
    print("[*] หมายเหตุ: Hashcat บน GPU จะเร็วกว่า Python มากสำหรับ MD5/SHA-256 (ระดับ MH/s-GH/s) ส่วน Bcrypt ยังคงช้าเสมอ")


def main() -> None:
    ap = argparse.ArgumentParser(description="วัดความเร็ว Offline Cracking สำหรับ Lab Grp2")
    ap.add_argument("--md5")
    ap.add_argument("--sha256")
    ap.add_argument("--bcrypt")
    ap.add_argument("--wordlist", default="small_wordlist.txt")
    args = ap.parse_args()

    with open(args.wordlist, encoding="utf-8", errors="ignore") as fh:
        wordlist = [line.strip() for line in fh if line.strip()]
    print(f"[*] Wordlist: {len(wordlist)} entries (การทดสอบจริงใช้ RockYou >= 10M รายการ)")
    benchmark()

    if args.md5:
        crack_fast(wordlist, load_hashes(args.md5), hashlib.md5, "MD5")
    if args.sha256:
        crack_fast(wordlist, load_hashes(args.sha256), hashlib.sha256, "SHA-256")
    if args.bcrypt:
        demo_bcrypt(wordlist, load_hashes(args.bcrypt))


if __name__ == "__main__":
    main()
