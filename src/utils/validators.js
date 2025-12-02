exports.isEmail = (v) => /\S+@\S+\.\S+/.test(v);

exports.validateRegister = (body) => {
  const errors = [];
  if (!body.email || !exports.isEmail(body.email)) errors.push('email');
  if (!body.password || body.password.length < 6) errors.push('password');
  return errors;
};
