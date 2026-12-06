import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, trim: true, unique: true },
    description: { type: String, trim: true },
    price: { type: Number, min: 0, required: true },
    costPrice: { type: Number, min: 0 },
    stock: {
      type: Number,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: "{VALUE} is not a whole number. Value must be an integer.",
      },
    },
    category: { type: String, required: true, trim: true },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 5,
      validate: {
        validator: Number.isInteger,
        message: "{VALUE} is not a whole number. Value must be an integer.",
      },
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  },
);

productSchema.index({ isActive: 1, _id: 1 });

const Product = mongoose.model("Product", productSchema);

export default Product;
