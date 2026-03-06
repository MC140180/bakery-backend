const User = require("../models/users");
const bcrypt = require("bcrypt");
const jwt = require('jsonwebtoken')
const moment = require("moment-timezone");

exports.login = async (req, res, next) => {
    const email = req.body.email
    const password = req.body.password

    const user = await User.findOne({where: {email: email}})
    if (!user) {
        return res.status(401).json({message: 'invalid credentials'})
    }

    const matched = await bcrypt.compare(password, user.password)
    if (!matched) {
        return res.status(401).json({message: 'invalid credentials'})
    }
    if (!user.registered) {
        return res.status(403).json({message: 'confirm email first'})
    }

    const token = jwt.sign({
        userId: user.id,
        role: [user.role],
    }, 'mostsecretpass', {expiresIn: '1h'})

    const refreshToken = jwt.sign({
        userId: user.id
    }, 'mostsecretpass', {expiresIn: '12h'})

    res.cookie('token', token, {
        maxAge: 3600000, // Cookie will expire in 1 hour
        httpOnly: true,  // Cookie is accessible only through HTTP(S), not JavaScript
    });

    res.cookie('token2', refreshToken, {
        maxAge: 3600000 * 12, // Cookie will expire in 12 hour
        httpOnly: true,
    })
    return res.status(200).json({
        userId: user.id,
        role: [user.role]
    })
}

exports.logout = async (req, res, next) => {
   res.clearCookie('token')
   res.clearCookie('token2')

  return  res.status(200).json({message: "logged out"})
}

exports.tokenRefresh = async (req, res, next) => {
    const refreshToken = req.cookies.token2

    try {
        const decodeToken = await jwt.verify(refreshToken, 'mostsecretpass')
        if (moment.unix(decodeToken.exp) <= moment()) {
            throw new Error('Refresh token expired')
        }

        const user = await User.findOne({where: {id: decodeToken.userId}})
        if (!user) {
            throw new Error('Suspicious action')
        }
        const newToken = await jwt.sign({
            userId: decodeToken.userId,
            role: [user.role]
        }, 'mostsecretpass', {expiresIn: '1h'})

        res.cookie('token', newToken, {
            maxAge: 3600000, // Cookie will expire in 1 hour
            httpOnly: true,  // Cookie is accessible only through HTTP(S), not JavaScript
        })

        return jwt.verify(newToken, 'mostsecretpass')
    } catch (e) {
        return res.status(500).json(e)
    }
}

exports.getLoggedUserRole = (req, res, next) => {
        if(req.user) {
            return res.status(200).json({
                userId: req.user.id,
                role: [req.user.role]
            })
        }
        return res.status(200).json({
            message: 'not logged'
        })
}
