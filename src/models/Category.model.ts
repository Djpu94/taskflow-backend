import mongoose, { Schema, Document } from 'mongoose';

export interface ICategory extends Document {
  nombre: string;
  color: string;
  userId: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre de la categoría es requerido'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres'],
      maxlength: [50, 'El nombre no puede exceder 50 caracteres'],
    },
    color: {
      type: String,
      required: [true, 'El color es requerido'],
      validate: {
        validator: (value: string) =>
          /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(value),
        message: 'Color debe ser un código hexadecimal válido (ej: #FF5733)',
      },
      default: '#1976D2',
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'El userId es requerido'],
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        const anyRet = ret as any;
        if (anyRet.password) {
          delete anyRet.password;
        }
        if (anyRet.__v !== undefined) {
          delete anyRet.__v;
        }
        return anyRet;
      },
    },
  }
);

// Ensure unique category name per user for active categories
CategorySchema.index({ nombre: 1, userId: 1, isActive: 1 }, { unique: true });
CategorySchema.index({ userId: 1, isActive: 1 });
CategorySchema.index({ userId: 1, createdAt: -1 });

// Pre-save middleware to trim nombre
CategorySchema.pre('save', function () {
  if (this.nombre) {
    this.nombre = this.nombre.trim();
  }
});

export const Category = mongoose.model<ICategory>('Category', CategorySchema);
