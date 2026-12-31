const authService = require('../services/authService');
const { validateLoginInput } = require('../validators/authValidator');

async function login(req, res, next) {
  try {
    const { email, password } = validateLoginInput(req.body);
    const result = await authService.login(email, password);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = await authService.getProfile(req.user.id);
    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  login,
  me,
};
