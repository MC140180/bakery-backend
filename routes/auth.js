const {Router} = require('express')
const authController = require('../controllers/auth')
const isAuth = require('../middleware/isAuth')

const router = Router()

router.post('/login', authController.login)
router.get('/logout', authController.logout)

router.get('/is-auth',isAuth, authController.getLoggedUserRole)
router.get('/refresh-token', authController.tokenRefresh)

module.exports = router
