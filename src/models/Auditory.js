const mongoose = require("mongoose");

const auditorySchema = new mongoose.Schema(
  {
    roomNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 1,
      maxlength: 20,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    specialization: {
      type: String,
      trim: true,
      maxlength: 160,
      default: "",
    },
    responsiblePerson: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    capacity: {
      type: Number,
      min: 1,
      max: 200,
      default: 15,
    },
    softwareIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Software",
      },
    ],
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

module.exports = mongoose.model("Auditory", auditorySchema);
