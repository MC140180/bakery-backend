const shopController = require("../controllers/shop");
const orderDeadline = require("../middleware/orderDeadline");
const { Router } = require("express");
const router = Router();

router.get("/cart", shopController.getCart);
router.post("/cart", shopController.addProductToCart);
router.delete("/cart/clear", shopController.clearCart);
router.put("/cart/update", shopController.updateCart);
router.delete("/cart/:productId", shopController.deleteProductFromCart);

// router.post('/order/:realisationDate', orderDeadline, shopController.postOrder)
router.post(
  "/order/:realisationDate",
  orderDeadline,
  shopController.updateOrder,
);
router.get("/order", shopController.getOrdersPerUser);
router.get("/order/:realisationDate", shopController.getOrderPerDay);

router.get("/return/all", shopController.getReturns);
router.get("/return/:returnDate", shopController.postReturn);
// router.patch('/return/:returnId', shopController.markReturnAsRealised)

router.get("/products", shopController.fetchProducts);
router.get("/products/:id", shopController.getProductById);

module.exports = router;
