const {Router} = require("express");
const adminController = require("../controllers/admin");
const router = Router()

router.post('/createAccount', adminController.createAccountAndSendEmail)

module.exports = router