import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { getQueueToken } from '@nestjs/bull';
import { Queue } from 'bull';
import { NotificationType } from '../entities/notification.entity';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let notificationsQueue: Queue;

  const mockNotificationData = {
    recipientId: 'user-1',
    actorId: 'user-2',
    postId: 'post-1',
    type: NotificationType.LIKE,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: getQueueToken('notifications'),
          useValue: {
            add: jest.fn(),
            getWaiting: jest.fn(),
            getActive: jest.fn(),
            getCompleted: jest.fn(),
            getFailed: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
    notificationsQueue = module.get<Queue>(getQueueToken('notifications'));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createNotification', () => {
    it('should add notification job to queue with correct options', async () => {
      const addSpy = jest.spyOn(notificationsQueue, 'add').mockResolvedValue({} as any);

      await service.createNotification(mockNotificationData);

      expect(addSpy).toHaveBeenCalledWith('create-notification', mockNotificationData, {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: 100,
        removeOnFail: 50,
      });
    });

    it('should handle different notification types', async () => {
      const addSpy = jest.spyOn(notificationsQueue, 'add').mockResolvedValue({} as any);

      const commentNotification = {
        ...mockNotificationData,
        type: NotificationType.COMMENT,
      };

      await service.createNotification(commentNotification);

      expect(addSpy).toHaveBeenCalledWith('create-notification', commentNotification, {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: 100,
        removeOnFail: 50,
      });
    });
  });

  describe('getQueueStats', () => {
    it('should return correct queue statistics', async () => {
      const mockWaiting = [{ id: '1' }, { id: '2' }];
      const mockActive = [{ id: '3' }];
      const mockCompleted = [{ id: '4' }, { id: '5' }, { id: '6' }];
      const mockFailed = [{ id: '7' }];

      jest.spyOn(notificationsQueue, 'getWaiting').mockResolvedValue(mockWaiting as any);
      jest.spyOn(notificationsQueue, 'getActive').mockResolvedValue(mockActive as any);
      jest.spyOn(notificationsQueue, 'getCompleted').mockResolvedValue(mockCompleted as any);
      jest.spyOn(notificationsQueue, 'getFailed').mockResolvedValue(mockFailed as any);

      const stats = await service.getQueueStats();

      expect(stats).toEqual({
        waiting: 2,
        active: 1,
        completed: 3,
        failed: 1,
      });
    });

    it('should return zero stats when queue is empty', async () => {
      jest.spyOn(notificationsQueue, 'getWaiting').mockResolvedValue([]);
      jest.spyOn(notificationsQueue, 'getActive').mockResolvedValue([]);
      jest.spyOn(notificationsQueue, 'getCompleted').mockResolvedValue([]);
      jest.spyOn(notificationsQueue, 'getFailed').mockResolvedValue([]);

      const stats = await service.getQueueStats();

      expect(stats).toEqual({
        waiting: 0,
        active: 0,
        completed: 0,
        failed: 0,
      });
    });
  });
});
