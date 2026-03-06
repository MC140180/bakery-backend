const User = require("../models/users");
const Token = require("../models/token");
const bcrypt = require("bcrypt");
const sequelize = require("../util/database");
const Address = require("../models/address");
const path = require("path");
const { promises: fs } = require("fs");

exports.activateAccount = async (req, res, next) => {
  const password = req.body.password;
  const confirmPassword = req.body.confirmPassword;
  if (password !== confirmPassword) {
    return res.status(410).send("passwords not equal");
  }

  const user = await User.findOne({
    include: {
      model: Token,
      where: { value: req.params.activationToken },
    },
  });
  if (!user) {
    return res.status(403).send("invalid token");
  }
  if (user.registered) {
    return res.status(402).send("already registered");
  }
  if (user.role === 1) {
    return res.status(403).send("forbidden");
  }

  user.password = bcrypt.hashSync(req.body.password, 10);
  user.registered = true;
  user.save().then(() => {
    return res.status(200).send("account activated");
  });
};

exports.generateResetPasswordToken = async (req, res, next) => {
  const email = req.body.email;
  let token = "";
  while (true) {
    token =
      Math.random().toString(36).substring(2) +
      Math.random().toString(36).substring(2);
    const tokenExist = await Token.findOne({ where: { value: token } });
    if (!tokenExist && token) {
      break;
    }
  }

  try {
    const user = await User.findOne({
      where: {
        email: email,
      },
    });
    if (!user) {
      return res.status(400).send("invalid token");
    }
    await user.createToken({
      value: token,
    });
  } catch (error) {
    return res.status(500).send("shit happens");
  }
  return res.json({
    token: token,
  });
};

exports.resetPassword = async (req, res, next) => {
  const resetToken = req.params.resetToken;
  try {
    await sequelize.transaction(async (t) => {
      const user = await User.findOne({
        include: {
          model: Token,
          where: {
            value: resetToken,
          },
        },
      });
      user.password = bcrypt.hashSync(req.body.password, 10);
      const token = await Token.findOne({ where: { value: resetToken } });

      await token.destroy({ transaction: t });
      await user.save({ transaction: t });
    });
  } catch (error) {
    return res.status(500).send("something went wrong");
  }
  return res.send("password changed");
};

exports.getAllUsers = async (req, res, next) => {
  let users;
  try {
    await sequelize.transaction(async (t) => {
      users = await User.findAll({ include: { model: Address } });
    });
  } catch (error) {
    return res.status(500).send("something went wrong");
  }
  return res.json(
    users.map((user) => {
      return {
        userId: user.id,
        address: user.addresses,
        name: user.name,
      };
    }),
  );
};
exports.setUserAvatar = async (req, res, next) => {
  try {
    await req.user.addAvatar({ name: req.file.filename });
  } catch (e) {
    return res.status(500).json({ message: "cannot add avatar" });
  }
  return res.status(200).json({
    message: "avatar added",
    avatarName: req.file.filename,
  });
};
exports.getUserAvatar = async (req, res, next) => {
  let avatar = await req.user.getAvatar({ userId: req.user.id });
  if (avatar) {
    try {
      const filePath = path.join(__dirname, "..", "/avatars/", avatar);
      const data = await fs.readFile(filePath);
      avatar = data.toString("base64");
    } catch (e) {
      return res.status(500).json({ message: "cannot get avatar" });
    }
  } else {
    return res.status(404).json({
      message: "avatar not found",
    });
  }
  return res.status(200).json({
    message: "avatar added",
    avatar: avatar,
    avatarName: req.file.filename,
  });
};
