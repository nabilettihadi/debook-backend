import { Test, TestingModule } from '@nestjs/testing';
import { PostsService } from './posts.service';
import { Repository, DataSource } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { Post } from '../entities/post.entity';
import { Like } from '../entities/like.entity';
import { User } from '../entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../entities/notification.entity';

describe('PostsService', () => {
  let service: PostsService;
  let postsRepository: Repository<Post>;
  let likesRepository: Repository<Like>;
  let usersRepository: Repository<User>;
  let notificationsService: NotificationsService;
  let dataSource: DataSource;

  const mockUser = {
    id: 'user-1',
    username: 'testuser',
    email: 'test@example.com',
    displayName: 'Test User',
  };

  const mockPost = {
    id: 'post-1',
    content: 'Test post content',
    authorId: 'user-1',
    author: mockUser,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockLike = {
    id: 'like-1',
    userId: 'user-2',
    postId: 'post-1',
    createdAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsService,
        {
          provide: getRepositoryToken(Post),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Like),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            remove: jest.fn(),
            count: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: NotificationsService,
          useValue: {
            createNotification: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: {
            transaction: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<PostsService>(PostsService);
    postsRepository = module.get<Repository<Post>>(getRepositoryToken(Post));
    likesRepository = module.get<Repository<Like>>(getRepositoryToken(Like));
    usersRepository = module.get<Repository<User>>(getRepositoryToken(User));
    notificationsService = module.get<NotificationsService>(NotificationsService);
    dataSource = module.get<DataSource>(DataSource);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createLike', () => {
    it('should successfully create a like', async () => {
      jest.spyOn(postsRepository, 'findOne').mockResolvedValue(mockPost as any);
      jest.spyOn(usersRepository, 'findOne').mockResolvedValue(mockUser as any);
      jest.spyOn(likesRepository, 'findOne').mockResolvedValue(null);
      jest.spyOn(likesRepository, 'create').mockReturnValue(mockLike as any);
      jest.spyOn(likesRepository, 'save').mockResolvedValue(mockLike as any);
      jest.spyOn(notificationsService, 'createNotification').mockResolvedValue(undefined);

      const result = await service.createLike('post-1', 'user-2');

      expect(result).toEqual(mockLike);
      expect(notificationsService.createNotification).toHaveBeenCalledWith({
        recipientId: 'user-1',
        actorId: 'user-2',
        postId: 'post-1',
        type: NotificationType.LIKE,
      });
    });

    it('should throw NotFoundException when post does not exist', async () => {
      jest.spyOn(postsRepository, 'findOne').mockResolvedValue(null);

      await expect(service.createLike('invalid-post', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when user does not exist', async () => {
      jest.spyOn(postsRepository, 'findOne').mockResolvedValue(mockPost as any);
      jest.spyOn(usersRepository, 'findOne').mockResolvedValue(null);

      await expect(service.createLike('post-1', 'invalid-user')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException when like already exists', async () => {
      jest.spyOn(postsRepository, 'findOne').mockResolvedValue(mockPost as any);
      jest.spyOn(usersRepository, 'findOne').mockResolvedValue(mockUser as any);
      jest.spyOn(likesRepository, 'findOne').mockResolvedValue(mockLike as any);

      await expect(service.createLike('post-1', 'user-2')).rejects.toThrow(
        ConflictException,
      );
    });

    it('should not create notification when user likes their own post', async () => {
      jest.spyOn(postsRepository, 'findOne').mockResolvedValue(mockPost as any);
      jest.spyOn(usersRepository, 'findOne').mockResolvedValue(mockUser as any);
      jest.spyOn(likesRepository, 'findOne').mockResolvedValue(null);
      jest.spyOn(likesRepository, 'create').mockReturnValue(mockLike as any);
      jest.spyOn(likesRepository, 'save').mockResolvedValue(mockLike as any);
      jest.spyOn(notificationsService, 'createNotification').mockResolvedValue(undefined);

      await service.createLike('post-1', 'user-1'); // Same user as post author

      expect(notificationsService.createNotification).not.toHaveBeenCalled();
    });
  });

  describe('getPostWithCounters', () => {
    it('should return post with counters', async () => {
      jest.spyOn(postsRepository, 'findOne').mockResolvedValue(mockPost as any);
      jest.spyOn(likesRepository, 'count').mockResolvedValue(5);

      const result = await service.getPostWithCounters('post-1');

      expect(result).toEqual({
        id: 'post-1',
        content: 'Test post content',
        author: {
          id: 'user-1',
          username: 'testuser',
          displayName: 'Test User',
        },
        likesCount: 5,
        commentsCount: 0,
        createdAt: mockPost.createdAt,
        updatedAt: mockPost.updatedAt,
      });
    });

    it('should throw NotFoundException when post does not exist', async () => {
      jest.spyOn(postsRepository, 'findOne').mockResolvedValue(null);

      await expect(service.getPostWithCounters('invalid-post')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
