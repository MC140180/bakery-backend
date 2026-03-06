const usersController = require("../controllers/users");
const { Router } = require("express");
const isOffice = require("../middleware/isOffice");
const isAuth = require("../middleware/isAuth");

const router = Router();

router.put("/activate/:activationToken", usersController.activateAccount);
router.post("/reset-password", usersController.generateResetPasswordToken);
router.patch("/reset-password/:resetToken", usersController.resetPassword);
router.get("/get-all", [isAuth, isOffice], usersController.getAllUsers);
router.post("/avatar", [isAuth], usersController.setUserAvatar);
router.get("/avatar", [isAuth], usersController.getUserAvatar);

module.exports = router;
