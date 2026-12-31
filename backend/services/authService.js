const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');
const HttpError = require('../utils/httpError');

const VALID_ROLES = new Set(['admin', 'pic', 'viewer']);
let dummyHash = null;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new HttpError(500, 'JWT_SECRET belum dikonfigurasi (minimal 32 karakter)');
  }
  return secret;
}

function getDummyHash() {
  if (!dummyHash) {
    dummyHash = bcrypt.hashSync('__sentra_dummy_password__', 10);
  }
  return dummyHash;
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    unit_id: user.unit_id,
    unit_code: user.unit_code,
    unit_name: user.unit_name,
  };
}

function signAccessToken(user) {
  const payload = {
    sub: user.id,
    role: user.role,
    unit_id: user.unit_id,
    email: user.email,
    name: user.name,
  };

  return jwt.sign(payload, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });
}

function verifyAccessToken(token) {
  let decoded;
  try {
    decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(401, 'Token tidak valid atau kedaluwarsa', 'INVALID_TOKEN');
  }

  const userId = Number(decoded.sub);
  const unitId = Number(decoded.unit_id);
  if (
    !Number.isInteger(userId) || userId <= 0
    || !Number.isInteger(unitId) || unitId <= 0
    || !VALID_ROLES.has(decoded.role)
  ) {
    throw new HttpError(401, 'Token tidak valid', 'INVALID_TOKEN');
  }

  return {
    id: userId,
    role: decoded.role,
    unit_id: unitId,
    email: decoded.email,
    name: decoded.name,
  };
}

async function login(email, password) {
  const user = await userRepository.findByEmail(email);
  const hashToCheck = user && user.is_active ? user.password_hash : getDummyHash();
  const isPasswordValid = await bcrypt.compare(password, hashToCheck);

  if (!user || !user.is_active || !isPasswordValid) {
    throw new HttpError(401, 'Email atau password salah', 'INVALID_CREDENTIALS');
  }

  const token = signAccessToken(user);
  return {
    token,
    user: toPublicUser(user),
  };
}

async function getProfile(userId) {
  const user = await userRepository.findById(userId);
  if (!user || !user.is_active) {
    throw new HttpError(401, 'Akun tidak ditemukan atau tidak aktif', 'INVALID_USER');
  }
  return toPublicUser(user);
}

module.exports = {
  VALID_ROLES,
  login,
  getProfile,
  signAccessToken,
  verifyAccessToken,
  toPublicUser,
};
