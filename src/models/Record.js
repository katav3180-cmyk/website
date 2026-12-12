const mongoose = require("mongoose");

const recordSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      trim: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    pairNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 4,
    },
    auditoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Auditory",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Унікальний індекс гарантує відсутність подвійного бронювання на рівні БД
recordSchema.index({ date: 1, pairNumber: 1, auditoryId: 1 }, { unique: true });

module.exports = mongoose.model("Record", recordSchema);
