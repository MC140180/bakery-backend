const sequelize = require('../util/database')
const Sequelize = require('sequelize')

const User = sequelize.define('user', {
    id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true
    },
    name: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    email: {
        type: Sequelize.STRING,
        allowNull: false,
        // validate: {
        //     isEmail: true,
        // }
    },
    password: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: ''
    },
    role: {
        type: Sequelize.INTEGER,
        allowNull: false,
        validate: {
            isIn: [[1, 2, 3]]
        }
    },
    registered: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
    }
})

module.exports = User