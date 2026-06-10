import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { connectDB, disconnectDB, getDBStatus } from '../src/config/database';
import { User } from '../src/models/User.model';
import { Category } from '../src/models/Category.model';
import { Task, TaskStatus } from '../src/models/Task.model';

describe('Database Configuration', () => {
  let mongoServer: MongoMemoryServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();

    await connectDB({
      uri,
      databaseName: 'test',
      retryAttempts: 1,
      retryDelay: 1000,
    });
  });

  afterAll(async () => {
    await disconnectDB();
    await mongoServer.stop();
  });

  describe('Connection', () => {
    it('should connect to database successfully', () => {
      expect(getDBStatus()).toBe(true);
      expect(mongoose.connection.readyState).toBe(1);
    });
  });

  describe('User Model', () => {
    it('should create a valid user', async () => {
      const userData = {
        nombre: 'Test User',
        email: 'test@example.com',
        rol: 'user' as const,
        emailVerified: true,
      };

      const user = new User(userData);
      await user.save();

      expect(user._id).toBeDefined();
      expect(user.nombre).toBe(userData.nombre);
      expect(user.email).toBe(userData.email);
      expect(user.rol).toBe(userData.rol);
      expect(user.createdAt).toBeDefined();
    });

    it('should not create user with duplicate email', async () => {
      const userData = {
        nombre: 'Duplicate User',
        email: 'duplicate@example.com',
        rol: 'user' as const,
      };

      await new User(userData).save();

      await expect(new User(userData).save()).rejects.toThrow();
    });

    it('should not create user with invalid email', async () => {
      const userData = {
        nombre: 'Invalid Email User',
        email: 'invalid-email',
        rol: 'user' as const,
      };

      await expect(new User(userData).save()).rejects.toThrow();
    });
  });

  describe('Category Model', () => {
    let userId: mongoose.Types.ObjectId;

    beforeEach(async () => {
      const user = new User({
        nombre: 'Category User',
        email: 'category@example.com',
        rol: 'user',
      });
      const savedUser = await user.save();
      userId = savedUser._id;
    });

    it('should create a valid category', async () => {
      const categoryData = {
        nombre: 'Work',
        color: '#FF5733',
        userId,
      };

      const category = new Category(categoryData);
      await category.save();

      expect(category._id).toBeDefined();
      expect(category.nombre).toBe(categoryData.nombre);
      expect(category.color).toBe(categoryData.color);
      expect(category.userId.toString()).toBe(userId.toString());
      expect(category.isActive).toBe(true);
    });

    it('should not create category with invalid color', async () => {
      const categoryData = {
        nombre: 'Invalid Color',
        color: 'not-a-color',
        userId,
      };

      await expect(new Category(categoryData).save()).rejects.toThrow();
    });
  });

  describe('Task Model', () => {
    let userId: mongoose.Types.ObjectId;
    let categoryId: mongoose.Types.ObjectId;

    beforeEach(async () => {
      const user = new User({
        nombre: 'Task User',
        email: 'task@example.com',
        rol: 'user',
      });
      const savedUser = await user.save();
      userId = savedUser._id;

      const category = new Category({
        nombre: 'Task Category',
        color: '#00FF00',
        userId,
      });
      const savedCategory = await category.save();
      categoryId = savedCategory._id;
    });

    it('should create a valid task', async () => {
      const taskData = {
        titulo: 'Complete project',
        descripcion: 'Finish the API implementation',
        estado: TaskStatus.IN_PROGRESS,
        fechaLimite: new Date(Date.now() + 7 * 86400000), // 7 days from now
        userId,
        categoriaId: categoryId,
      };

      const task = new Task(taskData);
      await task.save();

      expect(task._id).toBeDefined();
      expect(task.titulo).toBe(taskData.titulo);
      expect(task.estado).toBe(taskData.estado);
      expect(task.userId.toString()).toBe(userId.toString());
      expect(task.categoriaId?.toString()).toBe(categoryId.toString());
    });

    it('should create task without optional fields', async () => {
      const taskData = {
        titulo: 'Minimal task',
        userId,
      };

      const task = new Task(taskData);
      await task.save();

      expect(task._id).toBeDefined();
      expect(task.estado).toBe(TaskStatus.PENDING);
      expect(task.descripcion).toBeUndefined();
    });

    it('should not create task without title', async () => {
      const taskData = {
        userId,
      };

      await expect(new Task(taskData).save()).rejects.toThrow();
    });
  });
});
