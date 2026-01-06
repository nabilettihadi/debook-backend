import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { NotificationType } from '../entities/notification.entity';

export interface CreateNotificationData {
  recipientId: string;
  actorId: string;
  postId: string;
  type: NotificationType;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectQueue('notifications') private notificationsQueue: Queue,
  ) {}

  async createNotification(data: CreateNotificationData): Promise<void> {
    // Add notification job to queue for async processing
    await this.notificationsQueue.add('create-notification', data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: 100,
      removeOnFail: 50,
    });
  }

  async getQueueStats() {
    const waiting = await this.notificationsQueue.getWaiting();
    const active = await this.notificationsQueue.getActive();
    const completed = await this.notificationsQueue.getCompleted();
    const failed = await this.notificationsQueue.getFailed();

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
    };
  }
}
