const Product = require("../models/products");
const sequelize = require("../util/database");
const moment = require("moment-timezone");
const User = require("../models/users");
const ReturnOrderModel = require("../models/returnOrder");
const ReturnItems = require("../models/returnItems");
const Address = require("../models/address");
const fs = require("fs").promises;
const path = require("path");

exports.getCart = (req, res, next) => {
  req.user
    .getCart()
    .then((cart) => {
      return cart.getProducts();
    })
    .then((products) => {
      res.send(products.map((product) => product.cartItems));
    })
    .catch((error) => {
      res.send(error);
    });
};

exports.addProductToCart = async (req, res, next) => {
  const productId = req.body.productId;
  const quantity = req.body.quantity;
  try {
    const cart = await req.user.getCart();
    const productInCart = await cart.getProducts({ where: { id: productId } });
    const product = await Product.findByPk(productId);
    await cart.setProducts(product, {
      through: {
        quantity: productInCart
          ? productInCart[0].cartItems.quantity + quantity
          : quantity,
      },
    });
  } catch (error) {
    return res.send(error);
  }
  res.send("updated cart");
};

exports.deleteProductFromCart = async (req, res, next) => {
  const productId = req.params.productId;
  try {
    const cart = await req.user.getCart();
    let products = await cart.getProducts();

    products = products.filter((product) => product.id !== +productId);
    await cart.setProducts(products);
    await cart.save();

    res.send("product deleted");
  } catch (error) {
    res.status(500).send("not deleted");
  }
};

exports.clearCart = async (req, res, next) => {
  try {
    const cart = await req.user.getCart();

    await cart.setProducts([]);
    await cart.save();

    res.send("cart cleared");
  } catch (error) {
    res.status(500).send("not deleted");
  }
};

exports.updateCart = async (req, res, next) => {
  const productsReq = req.body.products || [];
  if (productsReq.length !== 0) {
    try {
      await sequelize.transaction(async (t) => {
        const cart = await req.user.getCart();
        await Promise.all(
          productsReq.map(async (product) => {
            const productToAdd = await Product.findByPk(product.id);
            await cart.addProduct(productToAdd, {
              through: { quantity: product.quantity },
              transaction: t,
            });
          }),
        );
        res.send("good");
      });
    } catch (e) {}
  }
};

exports.postOrder = async (req, res, next) => {
  const realisationDate = moment(req.params.realisationDate);
  const cart = await req.user.getCart();
  let products = await cart.getProducts();
  if (!products) {
    return res.send("cart is empty");
  }
  let order = await req.user.getOrders({
    where: { realisationDate: realisationDate },
  });
  order = order[0];
  if (order) {
    if (order.userId !== req.user.id) {
      return res.send("not authorized");
    }
  }
  try {
    const updatedOrder = await sequelize.transaction(async (t) => {
      if (!order) {
        order = await req.user.createOrder(
          { realisationDate: realisationDate.toDate() },
          { transaction: t },
        );
      }
      await order.addProducts(
        products.map(async (product) => {
          const productInOrder = await order.getProducts({
            where: { id: product.id },
          })[0];
          product.orderItems = {
            quantity: productInOrder
              ? product.cartItems.quantity + productInOrder.orderItems.quantity
              : product.cartItems.quantity,
          };
          return product;
        }),
        { transaction: t },
      );

      order = await order.save({ transaction: t });
      await cart.setProducts([], { transaction: t });

      return order;
    });
    products = await updatedOrder.getProducts();
    res.send(products);
  } catch (e) {
    res.status(500).json({
      message: "Product not added",
    });
  }
};

exports.updateOrder = async (req, res, next) => {
  const products = req.body.prods;
  const realisationDate = moment(req.params.realisationDate);
  let order = await req.user.getOrders({
    where: { realisationDate: realisationDate },
  });
  order = order[0];
  if (order) {
    if (order.userId !== req.user.id) {
      return res.send("not authorized");
    }
  }
  try {
    const updatedOrder = await sequelize.transaction(async (t) => {
      order.realisationDate = realisationDate.toDate();
      await order.addProducts(
        products.map((product) => {
          product = Product.findByPk(product.prodId);
          product.orderItems = { quantity: product.orderItems.quantity };
          return product;
        }),
        { transaction: t },
      );

      order = await order.save();

      return order;
    });
    const updatedProducts = await updatedOrder.getProducts();
    res.send(updatedProducts);
  } catch (e) {
    res.send("shit");
  }
};

exports.getOrdersPerUser = async (req, res, next) => {
  const order = await req.user.getOrders({
    include: {
      model: Product,
    },
  });
  res.send(order);
};

exports.getOrderPerDay = async (req, res, next) => {
  const order = await req.user.getOrders({
    where: {
      realisationDate: moment(req.params.realisationDate).toISOString(),
    },
    include: {
      model: Product,
    },
  });
  res.send(order);
};

exports.postReturn = async (req, res, next) => {
  const products = req.body.products;
  let returningUser = req.user;
  const returnDate = moment(req.params.returnDate);
  if (req.user.role !== 1) {
    if (!req.query.key) {
      return res.send("Bad request");
    }
    const foundUser = await User.findByPk(+req.query.key);
    if (!foundUser) {
      return res.status(401).send("bad bad request");
    }
    returningUser = foundUser;
  }
  try {
    const result = await sequelize.transaction(async (t) => {
      // Create a ReturnOrder for the returningUser
      const returnOrder = await returningUser.createReturnOrder(
        { returnDate: returnDate.toDate() },
        { transaction: t },
      );

      // Process each product in the array
      return await Promise.all(
        products.map(async (product) => {
          // Find the associated product for the ReturnOrder
          const existingProducts = await returnOrder.getProducts({
            where: { id: product.id },
          });

          if (existingProducts.length > 0) {
            // If the product already exists in the ReturnOrder, update its quantity
            const existingProductInstance = existingProducts[0];
            existingProductInstance.returnItems.quantity = product.quantity;

            // Save the changes
            await existingProductInstance.returnItems.save({ transaction: t });
            return existingProductInstance;
          } else {
            // If the product does not exist, create a new one and associate it with the ReturnOrder
            const productModel = await Product.findByPk(product.id);

            // Create the association between the product and the ReturnOrder
            await returnOrder.addProduct(productModel, {
              through: { quantity: product.quantity },
              transaction: t,
            });

            return productModel;
          }
        }),
      );
    });

    res.status(200).send(result);
  } catch (error) {
    console.error("Transaction error:", error);
    // Handle the error and send an appropriate response
    res.status(500).send("Internal Server Error");
  }
};

exports.getReturns = async (req, res, next) => {
  let returnOrders = await ReturnOrderModel.findAll();
  returnOrders = await Promise.all(
    returnOrders.map(async (returnOrder) => {
      // Assuming 'user' and 'products' are associations in your model
      const user = await returnOrder.getUser({ include: { model: Address } });
      const products = await returnOrder.getProducts();

      return {
        userName: user.name,
        returnDate: returnOrder.returnDate,
        address: user.addresses[0],
        prods: products.map((product) => {
          return {
            productName: product.name,
            quantity: product.returnItems.quantity,
          };
        }), // Convert Sequelize instances to plain objects
      };
    }),
  );

  return res.send(
    returnOrders.reduce((returnOrders, returnOrder) => {
      const existingOrder = returnOrders.find(
        (o) =>
          o.userName === returnOrder.userName &&
          o.address === returnOrder.address,
      );

      if (existingOrder) {
        // If the order already exists, update the quantities for each product
        returnOrder.prods.forEach((product) => {
          const existingProduct = existingOrder.prods.find(
            (p) => p.id === product.id,
          );

          if (existingProduct) {
            existingProduct.quantity += product.quantity;
          } else {
            existingOrder.prods.push({
              id: product.id,
              name: product.name,
              quantity: product.quantity,
            });
          }
        });

        // Save the additional returnDate value
        existingOrder.returnDates.push(returnOrder.returnDate);
      } else {
        // If the order does not exist, add it to the accumulator
        returnOrders.push({
          userName: returnOrder.userName,
          address: returnOrder.address,
          prods: returnOrder.prods.map((product) => ({
            name: product.productName,
            quantity: product.quantity,
          })),
          returnDates: [returnOrder.returnDate],
        });
      }

      return returnOrders;
    }, []),
  );
};

exports.markReturnAsRealised = async (req, res, next) => {
  const returnId = req.params.returnId;

  let returnOrder = await ReturnOrderModel.findByPk(returnId);

  returnOrder.realised = true;
  returnOrder = await returnOrder.save();

  return res.send(returnOrder);
};

exports.fetchProducts = async (req, res, next) => {
  let products = await Product.findAll();
  if (!products) {
    res.status(500).send("something went wrong");
  }
  for (const product of products) {
    if (product.picture) {
      try {
        const filePath = path.join(
          __dirname,
          "..",
          "/images/products/",
          product.picture,
        );
        const data = await fs.readFile(filePath);
        product.picture = data.toString("base64");
      } catch (error) {
        console.error(error);
        return res.status(500).send(error); // Handle the error and send a response
      }
    }
  }

  return res.send(products);
};

exports.getProductById = async (req, res, next) => {
  const id = req.params.id;
  const product = await Product.findByPk(id);
  if (!product) {
    res.status(500).send("something went wrong");
  }

  res.send(product);
};
