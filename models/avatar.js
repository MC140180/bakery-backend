const sequelize = require('../util/database')
const Sequelize = require("sequelize");

const Avatar = sequelize.define('avatar', {
    id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true
    },
    name: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true
    }
})

module.exports = Avatar