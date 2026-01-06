import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../src/entities/user.entity';
import { Post } from '../src/entities/post.entity';
import { Like } from '../src/entities/like.entity';

describe('Posts API (e2e)', () => {
  let app: INestApplication;
  let usersRepository: Repository<User>;
  let postsRepository: Repository<Post>;
  let likesRepository: Repository<Like>;

  let testUser: User;
  let testPost: Post;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        AppModule,
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [User, Post, Like],
          synchronize: true,
          logging: false,
        }),
        TypeOrmModule.forFeature([User, Post, Like]),
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    usersRepository = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
    postsRepository = moduleFixture.get<Repository<Post>>(getRepositoryToken(Post));
    likesRepository = moduleFixture.get<Repository<Like>>(getRepositoryToken(Like));

    // Create test user
    testUser = await usersRepository.save({
      username: 'testuser',
      email: 'test@example.com',
      displayName: 'Test User',
    });

    // Create test post
    testPost = await postsRepository.save({
      content: 'Test post content',
      authorId: testUser.id,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /v1/posts/:id/like', () => {
    it('should successfully like a post', async () => {
      const response = await request(app.getHttpServer())
        .post(`/v1/posts/${testPost.id}/like`)
        .set('x-user-id', testUser.id)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.postId).toBe(testPost.id);
      expect(response.body.data.userId).toBe(testUser.id);
      expect(response.body.data).toHaveProperty('createdAt');
    });

    it('should return 401 when x-user-id header is missing', async () => {
      const response = await request(app.getHttpServer())
        .post(`/v1/posts/${testPost.id}/like`)
        .expect(401);

      expect(response.body.message).toContain('x-user-id header is required');
    });

    it('should return 409 when user tries to like the same post twice', async () => {
      // First like
      await request(app.getHttpServer())
        .post(`/v1/posts/${testPost.id}/like`)
        .set('x-user-id', testUser.id)
        .expect(201);

      // Second like should fail
      const response = await request(app.getHttpServer())
        .post(`/v1/posts/${testPost.id}/like`)
        .set('x-user-id', testUser.id)
        .expect(409);

      expect(response.body.message).toContain('User has already liked this post');
    });

    it('should return 404 when post does not exist', async () => {
      const response = await request(app.getHttpServer())
        .post('/v1/posts/non-existent-post/like')
        .set('x-user-id', testUser.id)
        .expect(404);

      expect(response.body.message).toContain('Post not found');
    });
  });

  describe('GET /v1/posts/:id', () => {
    it('should return post with counters', async () => {
      // First, create a like to have some data
      await request(app.getHttpServer())
        .post(`/v1/posts/${testPost.id}/like`)
        .set('x-user-id', testUser.id)
        .expect(201);

      const response = await request(app.getHttpServer())
        .get(`/v1/posts/${testPost.id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(testPost.id);
      expect(response.body.data.content).toBe(testPost.content);
      expect(response.body.data.author.id).toBe(testUser.id);
      expect(response.body.data.author.username).toBe(testUser.username);
      expect(response.body.data.author.displayName).toBe(testUser.displayName);
      expect(response.body.data.likesCount).toBe(1);
      expect(response.body.data.commentsCount).toBe(0);
      expect(response.body.data).toHaveProperty('createdAt');
      expect(response.body.data).toHaveProperty('updatedAt');
    });

    it('should return 404 when post does not exist', async () => {
      const response = await request(app.getHttpServer())
        .get('/v1/posts/non-existent-post')
        .expect(404);

      expect(response.body.message).toContain('Post not found');
    });
  });

  describe('DELETE /v1/posts/:id/like', () => {
    it('should successfully unlike a post', async () => {
      // First, create a like
      await request(app.getHttpServer())
        .post(`/v1/posts/${testPost.id}/like`)
        .set('x-user-id', testUser.id)
        .expect(201);

      // Then unlike it
      const response = await request(app.getHttpServer())
        .delete(`/v1/posts/${testPost.id}/like`)
        .set('x-user-id', testUser.id)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Like removed successfully');
    });

    it('should return 404 when trying to unlike a post that was not liked', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/v1/posts/${testPost.id}/like`)
        .set('x-user-id', testUser.id)
        .expect(404);

      expect(response.body.message).toContain('Like not found');
    });
  });

  describe('POST /v1/posts', () => {
    it('should successfully create a post', async () => {
      const postData = { content: 'New test post content' };

      const response = await request(app.getHttpServer())
        .post('/v1/posts')
        .set('x-user-id', testUser.id)
        .send(postData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.content).toBe(postData.content);
      expect(response.body.data.authorId).toBe(testUser.id);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('createdAt');
    });

    it('should return 400 when content is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/v1/posts')
        .set('x-user-id', testUser.id)
        .send({})
        .expect(400);

      expect(response.body.message).toContain('content');
    });

    it('should return 400 when content is empty', async () => {
      const response = await request(app.getHttpServer())
        .post('/v1/posts')
        .set('x-user-id', testUser.id)
        .send({ content: '' })
        .expect(400);

      expect(response.body.message).toContain('content');
    });
  });
});
