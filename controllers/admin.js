const User = require("../models/users");
const sequelize = require("../util/database");

exports.createAccountAndSendEmail = async (req, res, next) => {
    const body = req.body.user
    const token = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2)
    const userExist = await User.findOne({where: {email: body.email.toLowerCase()}})

    if (userExist) {
        return res.send("user exist")
    }
    try {
    const userCreated =  await sequelize.transaction(async (t) => {
        return  await User.create({
                name: body.name,
                email: body.email.toLowerCase(),
                registered: false,
                role: body.role,
                addresses: body.address,
                tokens: {
                    value: token
                },
                cart:{}
            }, {
                include: ['addresses', 'tokens', 'cart'],
                transaction: t
            })
        })
        return res.status(201).send(userCreated)
    } catch (error) {
        return res.status(510).send("invalid data")
    }

}

