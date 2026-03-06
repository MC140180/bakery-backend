const sequelize = require('../util/database')
const Sequelize = require('sequelize')

const Product = sequelize.define('product', {
    id: {
        primaryKey: true,
        allowNull: false,
        autoIncrement: true,
        type: Sequelize.INTEGER
    },
    name: {
        type: Sequelize.STRING,
        allowNull: false
    },
    price: {
        type: Sequelize.DOUBLE,
        allowNull: false
    },
    picture: {
        type: Sequelize.STRING,
        allowNull: true
    },
    destination: {
        type: Sequelize.STRING,
        allowNull: false
    },
    // lastUpdateBy: {
    //     type: Sequelize.INTEGER,
    //     allowNull: true
    // }
})
Product.beforeCreate((instance, options) => {
    instance.yourField = instance.name.toLowerCase();
});

Product.beforeUpdate((instance, options) => {
    instance.yourField = instance.name.toLowerCase();
});
module.exports = Product