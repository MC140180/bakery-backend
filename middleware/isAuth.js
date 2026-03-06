const jwt = require('jsonwebtoken')
const User = require("../models/users");
const moment = require("moment-timezone");
const {tokenRefresh} = require("../controllers/auth");

module.exports = async (req,res,next) => {
    let token = req.cookies.token
    const refrToken = req.cookies.token2

    if(!token && !refrToken) {
            return res.status(401).json({message: 'Forbidden'})
    }
    try {
        if (token) {
            const decodedToken = await jwt.verify(token, 'mostsecretpass')
            if (moment() <= moment.unix(decodedToken.exp)) {
                token = decodedToken
            }
        } else {
            const refreshToken = await jwt.verify(refrToken, 'mostsecretpass')
            if (moment.unix(refreshToken.exp) <= moment()) {
                return res.status(401).json({message: 'Forbidden'})
            }
            token = await tokenRefresh(req, res, next)
        }

        User.findByPk(token.userId).then((user) => {
            req.user = user
            next()
        })
    }catch (e) {
       return res.status(500).send(e)
    }

}