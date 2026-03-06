const jwt = require('jsonwebtoken')

module.exports = (req,res,next) => {
    const token = req.cookies.token
    let decodedToken

    if (!token) {
        res.send('token not provided')
    }

    try {
        decodedToken = jwt.verify(token, 'mostsecretpass')
    } catch (error) {
        return res.status(500).send('shit happens')
    }

    if(decodedToken.role !== 1) {
        return res.send('forbidden')
    }

    next()
}