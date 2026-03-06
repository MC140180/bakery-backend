const jwt = require('jsonwebtoken')

module.exports = async (req,res,next) => {
    const token = req.cookies.token
    let decodedToken

    if (!token) {
        res.send('token not provided')
    }

    try {
        decodedToken = await jwt.verify(token, 'mostsecretpass')
        if(!decodedToken.role.includes(1)) {
            return res.status(401).send('forbiddensadasdsad')
        }
    } catch (error) {
        return res.status(500).send('shit asdasdasdsadas')
    }


    next()
}