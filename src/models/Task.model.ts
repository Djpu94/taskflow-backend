import mongoose, { Schema, Document } from 'mongoose';

export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in-progress',
  COMPLETED = 'completed',
}

export interface ITask extends Document {
  titulo: string;
  descripcion?: string;
  estado: TaskStatus;
  fechaLimite?: Date;
  userId: mongoose.Types.ObjectId;
  categoriaId?: mongoose.Types.ObjectId;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  fileMimeType?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>(
  {
    titulo: {
      type: String,
      required: [true, 'El título de la tarea es requerido'],
      trim: true,
      minlength: [3, 'El título debe tener al menos 3 caracteres'],
      maxlength: [200, 'El título no puede exceder 200 caracteres'],
      index: true,
    },
    descripcion: {
      type: String,
      trim: true,
      maxlength: [2000, 'La descripción no puede exceder 2000 caracteres'],
    },
    estado: {
      type: String,
      enum: {
        values: Object.values(TaskStatus),
        message: 'Estado debe ser: pending, in-progress, completed',
      },
      default: TaskStatus.PENDING,
      required: true,
      index: true,
    },
    fechaLimite: {
      type: Date,
      validate: {
        validator: function (value: Date) {
          // Ensure due date is not in the past (allow same day)
          return !value || value >= new Date(Date.now() - 86400000);
        },
        message: 'La fecha límite no puede ser en el pasado (excepto hoy)',
      },
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'El userId es requerido'],
      index: true,
    },
    categoriaId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      index: true,
    },
    fileUrl: {
      type: String,
      trim: true,
    },
    fileName: {
      type: String,
      trim: true,
    },
    fileSize: {
      type: Number,
      min: [0, 'El tamaño del archivo no puede ser negativo'],
    },
    fileMimeType: {
      type: String,
      trim: true,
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

// Compound indexes for efficient queries
TaskSchema.index({ userId: 1, estado: 1, fechaLimite: 1 });
TaskSchema.index({ userId: 1, categoriaId: 1 });
TaskSchema.index({ userId: 1, createdAt: -1 });
TaskSchema.index({ categoriaId: 1, estado: 1 });

// Text search index on title and description
TaskSchema.index(
  { titulo: 'text', descripcion: 'text' },
  { weights: { titulo: 10, descripcion: 5 }, name: 'text_search' }
);

// Virtual for checking if task is overdue
TaskSchema.virtual('isOverdue').get(function (this: ITask) {
  if (!this.fechaLimite || this.estado === TaskStatus.COMPLETED) {
    return false;
  }
  return this.fechaLimite < new Date();
});

// Pre-save middleware to trim fields
TaskSchema.pre('save', function () {
  if (this.titulo) {
    this.titulo = this.titulo.trim();
  }
  if (this.descripcion) {
    this.descripcion = this.descripcion.trim();
  }
});

export const Task = mongoose.model<ITask>('Task', TaskSchema);
