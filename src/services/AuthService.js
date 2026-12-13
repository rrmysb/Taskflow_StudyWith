const crypto = require('crypto');
const Student = require('../models/users/Student');
const Teacher = require('../models/users/Teacher');

class AuthService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  generate4DigitId(users) {
    const used = new Set(users.map((u) => Number(u.id)));
    let candidate = 1000 + Math.floor(Math.random() * 9000);
    let guard = 0;
    while (used.has(candidate) && guard < 9000) {
      candidate = 1000 + ((candidate - 999) % 9000);
      guard += 1;
    }
    return candidate;
  }

  _instantiateUser(record) {
    if (!record) return null;
    const Model = record.role === 'teacher' ? Teacher : Student;
    return new Model(record);
  }

  validateRegistration(data = {}) {
    const firstName = String(data.firstName || '').trim();
    const lastName = String(data.lastName || '').trim();
    const email = String(data.email || '').trim().toLowerCase();
    const username = String(data.username || '').trim();
    const password = String(data.password || '');
    const role = data.role === 'teacher' ? 'teacher' : 'student';
    const branch = String(data.branch || '').trim();

    if (firstName.length < 2) {
      return { error: 'Isim en az 2 karakter olmalidir.', status: 400 };
    }
    if (lastName.length < 2) {
      return { error: 'Soyisim en az 2 karakter olmalidir.', status: 400 };
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { error: 'Gecerli bir mail adresi giriniz.', status: 400 };
    }
    const usernameRegex = /^[A-Za-z0-9_.-]+$/;
    if (!username || /\s/.test(username) || !usernameRegex.test(username)) {
      return {
        error: 'Kullanici adi tek kelime olmali ve standart ozel karakterler (._-) icerebilir.',
        status: 400
      };
    }
    if (password.length < 4) {
      return { error: 'Sifre en az 4 karakter olmalidir.', status: 400 };
    }
    if (role === 'teacher' && !branch) {
      return { error: 'Ogretmen kaydi icin brans (branch) secimi zorunludur.', status: 400 };
    }

    return { ok: true, role, firstName, lastName, email, username, password, branch };
  }

  register(data = {}) {
    const check = this.validateRegistration(data);
    if (check.error) return { error: check.error, status: check.status };

    const users = this.userRepository.readAll();
    const emailExists = users.some((u) => String(u.email || '').toLowerCase() === check.email);
    const usernameExists = users.some(
      (u) => String(u.username || '').toLowerCase() === check.username.toLowerCase()
    );

    if (emailExists) {
      return { error: 'Bu mail kayitli, giris yapmayi deneyin.', status: 409 };
    }
    if (usernameExists) {
      return { error: 'Bu kullanici adi zaten kullanimda.', status: 409 };
    }

    const UserModel = check.role === 'teacher' ? Teacher : Student;
    const newUser = new UserModel({
      ...data,
      id: this.generate4DigitId(users),
      firstName: check.firstName,
      lastName: check.lastName,
      email: check.email,
      username: check.username,
      password: check.password,
      role: check.role,
      ...(check.role === 'teacher' ? { branch: check.branch } : {}),
      createdAt: new Date().toISOString()
    });

    users.push(newUser.toJSON());
    this.userRepository.writeAll(users);
    return { user: newUser.toPublicJSON(), status: 201 };
  }

  login({ identifier, username, email, password } = {}) {
    const key = String(identifier || username || email || '').trim().toLowerCase();
    if (!key || !password) {
      return { error: 'Kullanici adi/mail ve sifre zorunludur.', status: 400 };
    }

    const users = this.userRepository.readAll();
    const raw = users.find(
      (u) =>
        String(u.email || '').toLowerCase() === key ||
        String(u.username || '').toLowerCase() === key
    );

    if (!raw) {
      return { error: 'Kullanici bulunamadi.', status: 404 };
    }

    const model = this._instantiateUser(raw);
    if (!model || !model.verifyPassword(password)) {
      return { error: 'Sifre yanlis.', status: 401 };
    }

    return { user: model.toPublicJSON(), status: 200 };
  }

  changePassword(userId, currentPassword, newPassword) {
    if (!newPassword || String(newPassword).length < 4) {
      return { error: 'Yeni sifre en az 4 karakter olmalidir.', status: 400 };
    }
    const users = this.userRepository.readAll();
    const idx = users.findIndex((u) => Number(u.id) === Number(userId));
    if (idx === -1) return { error: 'Kullanici bulunamadi.', status: 404 };

    const model = this._instantiateUser(users[idx]);
    if (!model || !model.verifyPassword(currentPassword)) {
      return { error: 'Mevcut sifre yanlis.', status: 401 };
    }

    model.setPassword(newPassword);
    users[idx] = model.toJSON();
    this.userRepository.writeAll(users);
    return { user: model.toPublicJSON(), status: 200 };
  }

  requestPasswordReset(email) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const users = this.userRepository.readAll();
    const idx = users.findIndex((u) => String(u.email || '').toLowerCase() === normalizedEmail);
    if (idx === -1) {
      return { error: 'Bu mail adresi ile kayitli hesap bulunamadi.', status: 404 };
    }

    const code = String(crypto.randomInt(100000, 999999));
    const model = this._instantiateUser(users[idx]);
    model.resetCode = code;
    users[idx] = model.toJSON();
    this.userRepository.writeAll(users);
    return { resetCode: code, email: normalizedEmail, status: 200 };
  }

  resetPasswordWithCode(email, code, newPassword) {
    if (!newPassword || String(newPassword).length < 4) {
      return { error: 'Yeni sifre en az 4 karakter olmalidir.', status: 400 };
    }
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const users = this.userRepository.readAll();
    const idx = users.findIndex((u) => String(u.email || '').toLowerCase() === normalizedEmail);
    if (idx === -1) return { error: 'Kullanici bulunamadi.', status: 404 };

    const model = this._instantiateUser(users[idx]);
    if (!model || !model.resetCode || String(model.resetCode) !== String(code || '').trim()) {
      return { error: 'Gecersiz veya hatali dogrulama kodu.', status: 400 };
    }

    model.setPassword(newPassword);
    model.resetCode = null;
    users[idx] = model.toJSON();
    this.userRepository.writeAll(users);
    return { user: model.toPublicJSON(), status: 200 };
  }

  updateProfile(userId, patch = {}) {
    const users = this.userRepository.readAll();
    const idx = users.findIndex((u) => Number(u.id) === Number(userId));
    if (idx === -1) return { error: 'Kullanici bulunamadi.', status: 404 };

    if (patch.username) {
      const nextU = String(patch.username).trim();
      if (/\s/.test(nextU) || !/^[A-Za-z0-9_.-]+$/.test(nextU)) {
        return { error: 'Gecersiz kullanici adi formati.', status: 400 };
      }
      const taken = users.some(
        (u, i) => i !== idx && String(u.username || '').toLowerCase() === nextU.toLowerCase()
      );
      if (taken) return { error: 'Bu kullanici adi zaten kullanimda.', status: 409 };
      patch.username = nextU;
    }

    const current = users[idx];
    const merged = {
      ...current,
      firstName: patch.firstName !== undefined ? String(patch.firstName).trim() : current.firstName,
      lastName: patch.lastName !== undefined ? String(patch.lastName).trim() : current.lastName,
      username: patch.username !== undefined ? patch.username : current.username,
      avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : current.avatarUrl,
      examType: patch.examType !== undefined ? patch.examType : current.examType,
      selectedExams: patch.selectedExams !== undefined ? patch.selectedExams : current.selectedExams,
      shareWithTeacher:
        patch.shareWithTeacher !== undefined ? Boolean(patch.shareWithTeacher) : current.shareWithTeacher,
      branch: patch.branch !== undefined ? patch.branch : current.branch,
      bio: patch.bio !== undefined ? patch.bio : current.bio
    };

    const updated = this._instantiateUser(merged);
    users[idx] = updated.toJSON();
    this.userRepository.writeAll(users);
    return { user: updated.toPublicJSON(), status: 200 };
  }

  getAllUsers() {
    return this.userRepository
      .readAll()
      .map((u) => this._instantiateUser(u))
      .filter(Boolean)
      .map((m) => m.toPublicJSON());
  }

  getUserById(id) {
    const found = this.userRepository.readAll().find((u) => Number(u.id) === Number(id));
    const model = this._instantiateUser(found);
    return model ? model.toPublicJSON() : null;
  }

  getUserByUsername(username) {
    const found = this.userRepository
      .readAll()
      .find((u) => String(u.username || '').toLowerCase() === String(username || '').toLowerCase());
    const model = this._instantiateUser(found);
    return model ? model.toPublicJSON() : null;
  }
}

module.exports = AuthService;