'use strict';
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

// Three password levels (same contract as the DBA schema):
//   Login 1 (Weak)     : Unsalted MD5     — cracks offline in a fraction of a second
//   Login 2 (Moderate) : Unsalted SHA-256 — stronger than MD5, still far too fast for a KDF
//   Login 3 (Strong)   : Bcrypt (cost 12) — deliberately slow / adaptive, resists offline attack
const Passwords = {
  md5Hex(password) {
    return crypto.createHash('md5').update(password, 'utf8').digest('hex');
  },

  sha256Hex(password) {
    return crypto.createHash('sha256').update(password, 'utf8').digest('hex');
  },

  bcryptHash(password) {
    return bcrypt.hashSync(password, 12);
  },

  bcryptVerify(password, hash) {
    try {
      return bcrypt.compareSync(password, hash);
    } catch {
      return false;
    }
  },

  // Constant-time comparison of two equal-length hex digests (used by Login 2).
  timingSafeHexEqual(aHex, bHex) {
    if (aHex.length !== bHex.length) return false;
    try {
      return crypto.timingSafeEqual(Buffer.from(aHex, 'hex'), Buffer.from(bHex, 'hex'));
    } catch {
      return false;
    }
  },
};

module.exports = Passwords;
