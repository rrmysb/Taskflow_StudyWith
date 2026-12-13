const crypto = require('crypto');

class BaseUser {
  constructor({
    id,
    firstName,
    lastName,
    email,
    username,
    role,
    password,
    passwordHash = null,
    passwordSalt = null,
    resetCode = null,
    createdAt = new Date().toISOString()
  }) {
    if (new.target === BaseUser) {
      throw new Error('BaseUser soyut/temel siniftir; dogrudan orneklenemez.');
    }
    this.id = Number(id);
    this.firstName = String(firstName || '').trim();
    this.lastName = String(lastName || '').trim();
    this.email = String(email || '').trim().toLowerCase();
    this.username = String(username || '').trim();
    this.role = role;
    this.resetCode = resetCode;
    this.createdAt = createdAt;

    if (passwordHash && passwordSalt) {
      this.passwordSalt = passwordSalt;
      this.passwordHash = passwordHash;
    } else if (password) {
      this.passwordSalt = crypto.randomBytes(16).toString('hex');
      this.passwordHash = BaseUser.hashPassword(String(password), this.passwordSalt);
    } else {
      this.passwordSalt = null;
      this.passwordHash = null;
    }
  }

  static hashPassword(password, salt) {
    return crypto.scryptSync(String(password), String(salt), 64).toString('hex');
  }

  verifyPassword(password) {
    if (!password || !this.passwordHash || !this.passwordSalt) return false;
    const derived = BaseUser.hashPassword(String(password), this.passwordSalt);
    const a = Buffer.from(this.passwordHash, 'hex');
    const b = Buffer.from(derived, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  setPassword(newPassword) {
    this.passwordSalt = crypto.randomBytes(16).toString('hex');
    this.passwordHash = BaseUser.hashPassword(String(newPassword), this.passwordSalt);
    this.resetCode = null;
  }

  toJSON() {
    return {
      id: this.id,
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      username: this.username,
      role: this.role,
      passwordHash: this.passwordHash,
      passwordSalt: this.passwordSalt,
      resetCode: this.resetCode,
      createdAt: this.createdAt
    };
  }

  toPublicJSON() {
    const { passwordHash, passwordSalt, resetCode, ...safe } = this.toJSON();
    return safe;
  }
}

module.exports = BaseUser;