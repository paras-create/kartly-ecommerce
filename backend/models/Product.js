const mongoose = require('mongoose');

// Products fit MongoDB well: a T-shirt has size/color, a phone has
// storage/RAM, a book has author/pages — every category has different
// attributes. Forcing this into fixed SQL columns would mean either a
// huge sparse table or a separate table per category. A flexible
// `attributes` map avoids both.

const reviewSchema = new mongoose.Schema(
  {
    userId: { type: Number, required: true }, // references MySQL users.id
    userName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    category: { type: String, required: true, index: true },
    images: [{ type: String }], // image URLs
    stock: { type: Number, required: true, default: 0 },
    attributes: { type: Map, of: String, default: {} }, // e.g. { size: "M", color: "Red" }
    reviews: [reviewSchema],
  },
  { timestamps: true }
);

// virtual: average rating computed on the fly, not stored redundantly
productSchema.virtual('averageRating').get(function () {
  if (!this.reviews || this.reviews.length === 0) return 0;
  const sum = this.reviews.reduce((acc, r) => acc + r.rating, 0);
  return Math.round((sum / this.reviews.length) * 10) / 10;
});
productSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);
