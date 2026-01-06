import { Processor, Process } from '@nestjs/bull';
import type { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from '../entities/notification.entity';
import { User } from '../entities/user.entity';
import { Post } from '../entities/post.entity';

export interface NotificationJobData {
  recipientId: string;
  actorId: string;
  postId: string;
  type: NotificationType;
}

@Processor('notifications')
export class NotificationProcessor {
  private readonly logger = new Logger(NotificationProcessor.name);

  constructor(
    @InjectRepository(Notification)
    private notificationsRepository: Repository<Notification>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Post)
    private postsRepository: Repository<Post>,
  ) {}

  @Process('create-notification')
  async handleNotificationCreation(job: Job<NotificationJobData>) {
    const { recipientId, actorId, postId, type } = job.data;
    
    this.logger.log(`Processing notification: ${type} from ${actorId} to ${recipientId} for post ${postId}`);

    try {
      const [recipient, actor, post] = await Promise.all([
        this.usersRepository.findOne({ where: { id: recipientId } }),
        this.usersRepository.findOne({ where: { id: actorId } }),
        this.postsRepository.findOne({ where: { id: postId } }),
      ]);

      if (!recipient || !actor || !post) {
        this.logger.error(`Missing entities for notification creation`);
        return;
      }

      const existingNotification = await this.notificationsRepository.findOne({
        where: {
          recipientId,
          actorId,
          postId,
          type,
        },
      });

      if (existingNotification) {
        this.logger.log(`Notification already exists, skipping`);
        return;
      }

      const notification = this.notificationsRepository.create({
        recipientId,
        actorId,
        postId,
        type,
      });

      await this.notificationsRepository.save(notification);
      this.logger.log(`Notification created successfully: ${notification.id}`);
      
    } catch (error) {
      this.logger.error(`Failed to create notification: ${error.message}`, error.stack);
      throw error;
    }
  }
}
