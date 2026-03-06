const sequelize = require('../util/database')
const Sequelize = require('sequelize')

const Address = sequelize.define('address', {
    id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true
    },
    city: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    postalCode: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    street: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    localNumber: {
        type: Sequelize.STRING,
        allowNull: false,
    }
})

module.exports = Address