import mongoose from 'mongoose';

const photoSchema = new mongoose.Schema(
  {
    imageData: {
      type: Buffer,
      required: true,
    },
    contentType: {
      type: String,
      required: true,
      default: 'image/jpeg',
    },
    photoDate: {
      type: String,
      required: true,
    },
    caption: {
      type: String,
      default: '',
      trim: true,
    },
    likes: {
      type: Number,
      default: 0,
      min: 0,
    },
    likedBy: {
      type: [String],
      default: [],
    },
    ownerTokenHash: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  },
);

export const Photo =
  mongoose.models.Photo || mongoose.model('Photo', photoSchema);
